-- Only the score verifier can call these functions. Never grant them to a browser.
create schema fp_swing_private;
revoke all on schema fp_swing_private from public, anon, authenticated;
grant usage on schema fp_swing_private to service_role;

-- Only retain the 5 leaderboard rows. A nickname is a display name, not an account.
create table fp_swing_private.best (
  nickname text not null check (char_length(nickname) between 2 and 14
    and nickname ~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]{2,14}[0-9]{0,2}$'),
  city text not null check (city in ('stockholm','paris','ny')),
  dm integer not null check (dm between 1 and 11080),
  attempt uuid primary key,
  submitted_at timestamptz not null default clock_timestamp()
);
create unique index swing_name on fp_swing_private.best (lower(nickname));
alter table fp_swing_private.best enable row level security;

-- Short-lived, anonymous counters. No address, input replay or browser ID retained.
create table fp_swing_private.limits (
  bucket text primary key,
  expires timestamptz not null,
  uses integer not null
);
create index swing_expiry on fp_swing_private.limits(expires);
alter table fp_swing_private.limits enable row level security;
revoke all on fp_swing_private.best, fp_swing_private.limits from public, anon, authenticated;
grant select,insert,update,delete on fp_swing_private.best, fp_swing_private.limits to service_role;

create function public.fp_swing_list()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name',nickname,'city',city,'dm',dm)
    order by dm desc,submitted_at,attempt),'[]'::jsonb)
  from fp_swing_private.best;
$$;
revoke all on function public.fp_swing_list() from public, anon, authenticated;
grant execute on function public.fp_swing_list() to service_role;

create function public.fp_swing_save(p_name text,p_city text,p_dm integer,p_attempt uuid,p_bucket text)
returns jsonb language plpgsql volatile security invoker set search_path = '' as $$
declare
  previous integer;
  calls integer;
  result text;
begin
  -- Serialise the small compare/replace/trim transaction across all regions.
  perform pg_catalog.pg_advisory_xact_lock(4217247,1);
  if exists(select from fp_swing_private.best where attempt=p_attempt) then
    if not exists(select from fp_swing_private.best where attempt=p_attempt and
        nickname=p_name and city=p_city and dm=p_dm) then
      return jsonb_build_object('result','used');
    end if;
    return jsonb_build_object('result','saved','rows',public.fp_swing_list());
  end if;
  delete from fp_swing_private.limits where expires<=now();
  insert into fp_swing_private.limits as l values(p_bucket,now()+interval '1 minute',1)
    on conflict(bucket) do update set uses=l.uses+1 returning uses into calls;
  if calls>60 then return jsonb_build_object('result','wait'); end if;
  select dm into previous from fp_swing_private.best where lower(nickname)=lower(p_name);
  if previous>=p_dm then
    result:='shorter';
  elsif (select count(*) from fp_swing_private.best where dm>=p_dm)>=5 then
    result:='outside';
  else
    insert into fp_swing_private.best (nickname,city,dm,attempt)
      values(p_name,p_city,p_dm,p_attempt)
      on conflict (lower(nickname)) do update set nickname=excluded.nickname,
        city=excluded.city,dm=excluded.dm,attempt=excluded.attempt,submitted_at=clock_timestamp();
    delete from fp_swing_private.best where attempt in
      (select attempt from fp_swing_private.best order by dm desc,submitted_at,attempt offset 5);
    result:='saved';
  end if;
  return jsonb_build_object('result',result,'rows',public.fp_swing_list());
end;
$$;
revoke all on function public.fp_swing_save(text,text,integer,uuid,text) from public, anon, authenticated;
grant execute on function public.fp_swing_save(text,text,integer,uuid,text) to service_role;

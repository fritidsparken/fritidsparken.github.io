-- Apply after swing-scores.sql in a single transaction. Keep all existing jumps.
create unique index swing_city_name on fp_swing_private.best (city, lower(nickname));
drop index fp_swing_private.swing_name;

-- Keep 'rows' for clients that still show one combined list. A single snapshot
-- supplies all three local rankings, including empty courses.
create function public.fp_swing_boards()
returns jsonb language sql stable security invoker set search_path = '' as $$
  with scores as (
    select jsonb_build_object('name',nickname,'city',city,'dm',dm) as entry, city,
      row_number() over (order by dm desc,submitted_at,attempt) as position
    from fp_swing_private.best
  )
  select jsonb_build_object(
    'rows', coalesce(jsonb_agg(entry order by position) filter (where position<=5),'[]'::jsonb),
    'boards', jsonb_build_object(
      'stockholm', coalesce(jsonb_agg(entry order by position) filter (where city='stockholm'),'[]'::jsonb),
      'paris', coalesce(jsonb_agg(entry order by position) filter (where city='paris'),'[]'::jsonb),
      'ny', coalesce(jsonb_agg(entry order by position) filter (where city='ny'),'[]'::jsonb)
    )
  ) from scores;
$$;
revoke all on function public.fp_swing_boards() from public, anon, authenticated;
grant execute on function public.fp_swing_boards() to service_role;

create or replace function public.fp_swing_list()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select public.fp_swing_boards()->'rows';
$$;

create or replace function public.fp_swing_save(p_name text,p_city text,p_dm integer,p_attempt uuid,p_bucket text)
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
    return jsonb_build_object('result','saved') || public.fp_swing_boards();
  end if;
  delete from fp_swing_private.limits where expires<=now();
  insert into fp_swing_private.limits as l values(p_bucket,now()+interval '1 minute',1)
    on conflict(bucket) do update set uses=l.uses+1 returning uses into calls;
  if calls>60 then return jsonb_build_object('result','wait'); end if;
  select dm into previous from fp_swing_private.best where city=p_city and lower(nickname)=lower(p_name);
  if previous>=p_dm then
    result:='shorter';
  elsif (select count(*) from fp_swing_private.best where city=p_city and dm>=p_dm)>=5 then
    result:='outside';
  else
    insert into fp_swing_private.best (nickname,city,dm,attempt)
      values(p_name,p_city,p_dm,p_attempt)
      on conflict (city,lower(nickname)) do update set nickname=excluded.nickname,
        dm=excluded.dm,attempt=excluded.attempt,submitted_at=clock_timestamp();
    delete from fp_swing_private.best where attempt in
      (select attempt from fp_swing_private.best where city=p_city order by dm desc,submitted_at,attempt offset 5);
    result:='saved';
  end if;
  return jsonb_build_object('result',result) || public.fp_swing_boards();
end;
$$;
revoke all on function public.fp_swing_save(text,text,integer,uuid,text) from public, anon, authenticated;
grant execute on function public.fp_swing_save(text,text,integer,uuid,text) to service_role;

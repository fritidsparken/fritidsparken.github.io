-- Apply after swing-city-boards.sql. One transaction, no browser access to the RPCs.
-- Period 1970-01-01 is the all-time board. Weeks begin Monday, Stockholm time.
select pg_catalog.pg_advisory_xact_lock(4217247,1);
create schema fp_records_private;
revoke all on schema fp_records_private from public, anon, authenticated;
grant usage on schema fp_records_private to service_role;
create table fp_records_private.best (
  game text not null check (game ~ '^[a-z0-9-]{1,36}$'),
  course text not null check (course ~ '^[a-z0-9-]{1,60}$'),
  period date not null,
  nickname text not null check (char_length(nickname) between 2 and 14
    and nickname ~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]{2,14}[0-9]{0,2}$'),
  -- Negative for lower-is-better games. Never take the direction from a player.
  points integer not null check (points <> 0),
  attempt uuid not null,
  entered timestamptz not null default clock_timestamp(),
  primary key (period,attempt)
);
create unique index records_name on fp_records_private.best (game,course,period,lower(nickname));
alter table fp_records_private.best enable row level security;
revoke all on fp_records_private.best from public, anon, authenticated;
grant select,insert,update,delete on fp_records_private.best to service_role;
create policy score_service on fp_records_private.best to service_role using (true) with check (true);
create function fp_records_private.monday()
returns date language sql stable security invoker set search_path='' as $$
  select date_trunc('week',now() at time zone 'Europe/Stockholm')::date;
$$;
revoke execute on function fp_records_private.monday() from public, anon, authenticated;
grant execute on function fp_records_private.monday() to service_role;

-- Preserve existing scores, names and tiebreak order. No need to replay old jumps.
insert into fp_records_private.best (game,course,period,nickname,points,attempt,entered)
select 'empire-swing',city,p,nickname,dm,attempt,submitted_at
from fp_swing_private.best cross join (values(date '1970-01-01'),(fp_records_private.monday())) as periods(p)
where p=date '1970-01-01' or (submitted_at at time zone 'Europe/Stockholm')::date>=p;

create function public.fp_records_list(p_game text)
returns jsonb language sql stable security invoker set search_path='' as $$
  with results as (
    select course,period,jsonb_agg(jsonb_build_object('name',nickname,'value',abs(points))
      order by points desc,entered,attempt) as entries
    from fp_records_private.best
    where game=p_game and period in (date '1970-01-01',fp_records_private.monday())
    group by course,period
  )
  select jsonb_build_object('monday',fp_records_private.monday(),
    'all',coalesce(jsonb_object_agg(course,entries) filter (where period=date '1970-01-01'),'{}'::jsonb),
    'week',coalesce(jsonb_object_agg(course,entries) filter (where period=fp_records_private.monday()),'{}'::jsonb))
  from results;
$$;
revoke all on function public.fp_records_list(text) from public,anon,authenticated;
grant execute on function public.fp_records_list(text) to service_role;

create function public.fp_records_save(p_game text,p_course text,p_name text,p_points integer,p_attempt uuid,p_bucket text)
returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare
  week_start date:=fp_records_private.monday();
  scope date;
  previous integer;
  calls integer;
  status text:='outside';
begin
  -- Small, serialized transactions avoid competing for fifth place across regions.
  perform pg_catalog.pg_advisory_xact_lock(4217247,1);
  if exists(select from fp_records_private.best where attempt=p_attempt) then
    if not exists(select from fp_records_private.best where attempt=p_attempt and
      game=p_game and course=p_course and nickname=p_name and points=p_points) then
      return jsonb_build_object('result','used');
    end if;
    return public.fp_records_list(p_game)||jsonb_build_object('result','saved');
  end if;
  delete from fp_swing_private.limits where expires<=now();
  insert into fp_swing_private.limits as l values(p_bucket,now()+interval '1 minute',1)
    on conflict(bucket) do update set uses=l.uses+1 returning uses into calls;
  if calls>60 then return jsonb_build_object('result','wait'); end if;
  delete from fp_records_private.best where period<>date '1970-01-01' and period<week_start;
  foreach scope in array array[date '1970-01-01',week_start] loop
    select points into previous from fp_records_private.best
      where game=p_game and course=p_course and period=scope and lower(nickname)=lower(p_name);
    if previous>=p_points then
      if status<>'saved' then status:='shorter';end if;
      continue;
    end if;
    if (select count(*) from fp_records_private.best where game=p_game and course=p_course
        and period=scope and points>=p_points)>=5 then continue; end if;
    insert into fp_records_private.best (game,course,period,nickname,points,attempt)
      values(p_game,p_course,scope,p_name,p_points,p_attempt)
      on conflict (game,course,period,lower(nickname)) do update set nickname=excluded.nickname,
        points=excluded.points, attempt=excluded.attempt, entered=clock_timestamp();
    delete from fp_records_private.best where period=scope and attempt in
      (select attempt from fp_records_private.best where game=p_game and course=p_course and period=scope
       order by points desc,entered,attempt offset 5);
    status:='saved';
  end loop;
  return public.fp_records_list(p_game)||jsonb_build_object('result',status);
end;
$$;
revoke all on function public.fp_records_save(text,text,text,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.fp_records_save(text,text,text,integer,uuid,text) to service_role;

-- Preserve both older Swing response contracts, including the combined list.
-- Only swing-scores (with physics verification) accepts new jumps.
create or replace function public.fp_swing_boards()
returns jsonb language sql stable security invoker set search_path='' as $$
  with scores as (
    select jsonb_build_object('name',nickname,'city',course,'dm',points) as entry, course,period,
      row_number() over (partition by period order by points desc,entered,attempt) as position
    from fp_records_private.best where game='empire-swing'
  ), maps as (
    select p,jsonb_build_object(
      'stockholm',coalesce(jsonb_agg(entry order by position) filter (where course='stockholm'),'[]'::jsonb),
      'paris',coalesce(jsonb_agg(entry order by position) filter (where course='paris'),'[]'::jsonb),
      'ny',coalesce(jsonb_agg(entry order by position) filter (where course='ny'),'[]'::jsonb)
    ) as boards from (values(date '1970-01-01'),(fp_records_private.monday())) as periods(p)
      left join scores on period=p group by p
  )
  select jsonb_build_object(
    'rows',(select coalesce(jsonb_agg(entry order by position),'[]'::jsonb) from scores where position<=5 and period=date '1970-01-01'),
    'boards',(select boards from maps where p=date '1970-01-01'),
    'weekly',(select boards from maps where p=fp_records_private.monday()));
$$;
create or replace function public.fp_swing_save(p_name text,p_city text,p_dm integer,p_attempt uuid,p_bucket text)
returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare outcome jsonb;
begin
  if p_city not in ('ny','paris','stockholm') or p_dm not between 1 and 11080 then
    raise exception 'Invalid jump';
  end if;
  outcome:=public.fp_records_save('empire-swing',p_city,p_name,p_dm,p_attempt,p_bucket);
  return jsonb_build_object('result',outcome->>'result') || public.fp_swing_boards();
end;
$$;

-- Review/deploy separately, before the Edge Function and frontend.
-- Existing aggregate tables, grants and RLS are retained. Run in a transaction.
begin;

alter table fp_activity_private.sessions
  add column if not exists is_active boolean not null default true;

create or replace function public.fp_activity_event(p_session uuid, p_activity text, p_action text)
returns void
language plpgsql
security invoker
set search_path to ''
as $function$
declare
  prior fp_activity_private.sessions%rowtype;
  delta integer;
  inserted integer;
  d date := (now() at time zone 'Europe/Stockholm')::date;
begin
  if p_session is null or p_activity is null or p_activity !~ '^[a-z0-9-]{1,60}$'
      or p_action is null or p_action not in ('open','tick','pause','resume','stop') then
    raise exception 'invalid event';
  end if;

  if p_action='open' then
    -- Atomic and idempotent while this visit exists, even after 10 seconds.
    insert into fp_activity_private.sessions(session_id,activity_id,last_seen,is_active)
      values(p_session,p_activity,now(),true) on conflict(session_id) do nothing;
    get diagnostics inserted = row_count;
    if inserted=1 then
      insert into fp_activity_private.daily_counts(day,activity_id,opens)
        values(d,p_activity,1)
        on conflict(day,activity_id) do update set opens=fp_activity_private.daily_counts.opens+1;
    end if;
  else
    select * into prior from fp_activity_private.sessions
      where session_id=p_session for update;
    if prior.session_id is null or prior.activity_id<>p_activity then
      return;
    end if;

    if p_action='resume' then
      -- Do not credit time between pause and resume, or count a second opening.
      -- Reset even if a preceding pause request was lost on the network.
      update fp_activity_private.sessions set is_active=true,last_seen=now()
        where session_id=p_session;
    else
      if prior.is_active then
        -- Server-measured time, capped to limit overcount after failures or throttling.
        delta:=least(30,greatest(0,floor(extract(epoch from(now()-prior.last_seen)))::integer));
        if delta>0 then
          insert into fp_activity_private.daily_counts(day,activity_id,seconds)
            values(d,p_activity,delta)
            on conflict(day,activity_id) do update set seconds=fp_activity_private.daily_counts.seconds+excluded.seconds;
        end if;
        -- Keep fractional time for very short tick intervals (normally 30 s).
        if delta>0 or p_action<>'tick' then
          update fp_activity_private.sessions set last_seen=now(),is_active=(p_action='tick')
            where session_id=p_session;
        end if;
      end if;
      if p_action='stop' then
        delete from fp_activity_private.sessions where session_id=p_session;
      end if;
    end if;
  end if;
  if random()<0.01 then
    delete from fp_activity_private.sessions where last_seen<now()-interval '1 day';
  end if;
end
$function$;

-- CREATE OR REPLACE retains the existing RPC ACL. Enforce service-only access explicitly.
revoke execute on function public.fp_activity_event(uuid,text,text) from public,anon,authenticated;
grant execute on function public.fp_activity_event(uuid,text,text) to service_role;

-- Both time and opens are ranked in the browser. Do not truncate by opens
-- before the time ranking has seen every activity in the same 30-day window.
create or replace function public.fp_activity_leaderboard()
returns table(activity_id text, opens bigint, seconds bigint)
language sql
stable
security invoker
set search_path to ''
as $function$
  select d.activity_id, sum(d.opens)::bigint, sum(d.seconds)::bigint
  from fp_activity_private.daily_counts as d
  where d.day >= (now() at time zone 'Europe/Stockholm')::date - 29
  group by d.activity_id
  order by sum(d.opens) desc, sum(d.seconds) desc, d.activity_id
$function$;
revoke execute on function public.fp_activity_leaderboard() from public,anon,authenticated;
grant execute on function public.fp_activity_leaderboard() to service_role;
commit;

-- Run only against a staging/local DB with supabase/activity-stats.sql applied.
-- This test uses one transaction and rolls back all synthetic data.
begin;
do $$
declare
  v_session uuid := gen_random_uuid();
  v_id text := 'qa-stat-' || replace(v_session::text,'-','');
  v_opens bigint;
  v_seconds bigint;
begin
  perform public.fp_activity_event(v_session,v_id,'open');
  update fp_activity_private.sessions set last_seen=now()-interval '15 seconds' where session_id=v_session;
  perform public.fp_activity_event(v_session,v_id,'open');
  perform public.fp_activity_event(v_session,v_id,'tick');
  update fp_activity_private.sessions set last_seen=now()-interval '7 seconds' where session_id=v_session;
  perform public.fp_activity_event(v_session,v_id,'pause');
  update fp_activity_private.sessions set last_seen=now()-interval '10 minutes' where session_id=v_session;
  perform public.fp_activity_event(v_session,v_id,'tick');
  perform public.fp_activity_event(v_session,v_id,'resume');
  update fp_activity_private.sessions set last_seen=now()-interval '60 seconds' where session_id=v_session;
  perform public.fp_activity_event(v_session,v_id,'tick');
  update fp_activity_private.sessions set last_seen=now()-interval '3 seconds' where session_id=v_session;
  perform public.fp_activity_event(v_session,v_id,'stop');
  select sum(opens),sum(seconds) into v_opens,v_seconds from fp_activity_private.daily_counts where activity_id=v_id;
  if v_opens is distinct from 1 or v_seconds is distinct from 55 then
    raise exception 'expected one open and 55s, got % / %',v_opens,v_seconds;
  end if;
  if exists(select from fp_activity_private.sessions where session_id=v_session) then
    raise exception 'session was not cleaned up';
  end if;
  if has_function_privilege('anon','public.fp_activity_event(uuid,text,text)','execute')
     or has_function_privilege('authenticated','public.fp_activity_event(uuid,text,text)','execute') then
    raise exception 'public RPC write privilege';
  end if;
end
$$;
rollback;

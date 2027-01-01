-- Run after game-records.sql on a local test database.
begin;
set local role service_role;
do $$
declare
  r jsonb;
  key uuid:=gen_random_uuid();
begin
  if has_function_privilege('anon','public.fp_records_list(text)','execute')
    or has_function_privilege('authenticated','public.fp_records_save(text,text,text,integer,uuid,text)','execute')
    or has_schema_privilege('anon','fp_records_private','usage') then raise exception 'grants';end if;
  for i in 1..6 loop
    r:=public.fp_records_save('test','lap','TestFisk'||i,-(40000+i),gen_random_uuid(),'test');
  end loop;
  if r->>'result'<>'outside' or jsonb_array_length(r#>'{week,lap}')<>5 or r#>>'{all,lap,0,name}'<>'TestFisk1' then raise exception 'ranking'; end if;
  if public.fp_records_save('test','lap','Nemo',-40005,gen_random_uuid(),'test')->>'result'<>'outside' then raise exception 'oldest tie';end if;
  r:=public.fp_records_save('test','lap','testfisk5',-30000,key,'test');
  if r#>>'{all,lap,0,name}'<>'testfisk5' or r#>>'{week,lap,0,value}'<>'30000' then raise exception 'improvement';end if;
  if public.fp_records_save('test','lap','testfisk5',-30000,key,'test')<>r then raise exception 'retry';end if;
  if public.fp_records_save('test','new','testfisk5',-30000,key,'test')->>'result'<>'used' then raise exception 'replay';end if;
  update fp_records_private.best set period=period-7 where game='test' and period=fp_records_private.monday();
  if (public.fp_records_list('test')->'week')<>'{}'::jsonb then raise exception 'rollover';end if;
  r:=public.fp_records_save('test','lap','TestFisk1',-50000,gen_random_uuid(),'test');
  if r->>'result'<>'saved' or r#>>'{week,lap,0,value}'<>'50000' or r#>>'{all,lap,1,value}'<>'40001' then raise exception 'week only';end if;
  r:=public.fp_records_save('test','combo','TestFisk1',400,gen_random_uuid(),'test');
  r:=public.fp_records_save('test','combo','TestFisk2',500,gen_random_uuid(),'test');
  if r#>>'{all,combo,0,value}'<>'500' or r#>>'{all,lap,0,value}'<>'30000' then raise exception 'courses';end if;
  r:=public.fp_swing_save('TestSvala','ny',11080,gen_random_uuid(),'test');
  if r->>'result'<>'saved' or r#>>'{weekly,ny,0,dm}'<>'11080' or r#>>'{boards,ny,0,dm}'<>'11080'
    or r->'rows'<>public.fp_swing_list() then raise exception 'swing'; end if;
end $$;
select 'pass' as records_tests;
rollback;

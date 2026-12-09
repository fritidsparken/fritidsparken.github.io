-- Apply once to the Fritidsparken Supabase project.
begin;
create schema if not exists fp_site_private;
revoke all on schema fp_site_private from public, anon, authenticated;
grant usage on schema fp_site_private to anon, authenticated;

create table fp_site_private.site_likes (
  browser_hash bytea primary key
);
alter table fp_site_private.site_likes enable row level security;
revoke all on fp_site_private.site_likes from public, anon, authenticated;

-- The random browser token authorizes changes to its own vote.
-- Store only the hash and return only the shared total and the caller's state.
create function fp_site_private.site_like(p_browser_id uuid, p_liked boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  browser_key bytea := pg_catalog.sha256(pg_catalog.convert_to(p_browser_id::text, 'UTF8'));
begin
  if p_liked is not null and browser_key is null then
    raise exception 'A browser token is required' using errcode = '22023';
  end if;

  if p_liked is true then
    insert into fp_site_private.site_likes (browser_hash)
    values (browser_key)
    on conflict (browser_hash) do nothing;
  elsif p_liked is false then
    delete from fp_site_private.site_likes where browser_hash = browser_key;
  end if;

  return (
    select pg_catalog.jsonb_build_object(
      'total', count(*),
      'liked', coalesce(bool_or(browser_hash = browser_key), false)
    )
    from fp_site_private.site_likes
  );
end;
$$;

revoke all on function fp_site_private.site_like(uuid, boolean) from public, anon, authenticated;
grant execute on function fp_site_private.site_like(uuid, boolean) to anon, authenticated;

create function public.fp_site_like(p_browser_id uuid default null, p_liked boolean default null)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select fp_site_private.site_like(p_browser_id, p_liked);
$$;

revoke all on function public.fp_site_like(uuid, boolean) from public, anon, authenticated;
grant execute on function public.fp_site_like(uuid, boolean) to anon, authenticated;

notify pgrst, 'reload schema';
commit;

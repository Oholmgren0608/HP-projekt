-- 0046: städning av profilbilder som saknar ägare.
--
-- När ett konto raderas försvinner raden i user_avatars, men inte filen i den
-- publika bucketen avatars. Det schemalagda jobbet
-- (api/cron/studiehjalp-purge) hämtar sådana filer här och tar bort dem.
-- Filer yngre än 24 timmar lämnas, så att en pågående uppladdning får sin rad.
--
-- Säkerhet (AGENTS.md regel 6): security definer för att kunna läsa
-- storage.objects; bara service_role får köra den. Inga policyer ändras.

create or replace function public.avatar_storage_orphans(p_limit integer default 200)
returns table (name text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'FORBIDDEN';
  end if;
  return query
    select o.name::text
      from storage.objects o
     where o.bucket_id = 'avatars'
       and o.created_at < now() - interval '24 hours'
       and not exists (
         select 1 from public.user_avatars a
          where a.path = o.name
       )
     order by o.created_at
     limit least(greatest(coalesce(p_limit, 200), 1), 1000);
end;
$$;

revoke execute on function public.avatar_storage_orphans(integer) from public, anon, authenticated;
grant execute on function public.avatar_storage_orphans(integer) to service_role;

-- Verifiering av 0044 (körs för hand i SQL-editorn efter db:push).
-- Varje block ska ge det som står i kommentaren. Inget här ändrar data varaktigt:
-- allt körs i en transaktion som rullas tillbaka.
begin;

-- 1. RLS är på och klienter kan inte skriva.
select relrowsecurity from pg_class where relname = 'larare_anvandning';            -- true
select has_table_privilege('authenticated', 'public.larare_anvandning', 'INSERT'); -- false
select has_table_privilege('authenticated', 'public.larare_anvandning', 'UPDATE'); -- false
select has_table_privilege('anon', 'public.larare_anvandning', 'SELECT');          -- false

-- 2. Bara service_role får räkna upp.
select has_function_privilege('authenticated', 'public.larare_forbruka(uuid, integer)', 'EXECUTE'); -- false
select has_function_privilege('anon', 'public.larare_forbruka(uuid, integer)', 'EXECUTE');          -- false
select has_function_privilege('service_role', 'public.larare_forbruka(uuid, integer)', 'EXECUTE');  -- true

-- 3. Taket håller: med tak 2 tillåts två anrop och det tredje nekas.
do $$
declare
  v_user uuid := (select id from auth.users limit 1);
  r record;
  n integer := 0;
begin
  if v_user is null then raise notice 'ingen användare att testa med'; return; end if;
  delete from public.larare_anvandning where user_id = v_user;
  for i in 1..3 loop
    select * into r from public.larare_forbruka(v_user, 2);
    if r.tillatet then n := n + 1; end if;
  end loop;
  if n <> 2 then raise exception 'taket släppte igenom % anrop', n; end if;
  raise notice 'ok: % av 3 anrop tilläts med tak 2', n;
end $$;

-- 4. En inloggad användare ser bara sina egna rader (policyn).
select polname, polcmd from pg_policy where polrelid = 'public.larare_anvandning'::regclass; -- select_own, r

rollback;

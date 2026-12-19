-- 0044: dagligt tak för AI-läraren (/larare, Oscar 2026-12-19).
--
-- * Läraren kräver inloggning. Varje anrop till POST /api/larare räknas mot ett
--   tak per användare och dygn (svensk tid). Servern (service-role) räknar upp
--   med larare_forbruka(), som är atomisk så att parallella anrop inte kan
--   passera taket.
-- * Tanken är att läraren blir en premiumfunktion när prenumerationer byggs
--   (AGENTS.md §2). Tills dess kräver den bara konto, och taket är samma för alla.
--
-- Säkerhet (AGENTS.md regel 6): RLS på larare_anvandning; användaren får läsa
-- sina egna rader (för att visa hur mycket som är kvar) men aldrig skriva.
-- Bara service-role får köra larare_forbruka().
-- Test: supabase/manual/0044_ai_larare_tak_verify.sql.

create table if not exists public.larare_anvandning (
  user_id uuid not null references auth.users (id) on delete cascade,
  dag date not null,
  anrop integer not null default 0 check (anrop >= 0),
  primary key (user_id, dag)
);
alter table public.larare_anvandning enable row level security;
revoke all on public.larare_anvandning from public, anon, authenticated;
grant select on public.larare_anvandning to authenticated;
drop policy if exists "larare_anvandning_select_own" on public.larare_anvandning;
create policy "larare_anvandning_select_own" on public.larare_anvandning
  for select to authenticated using (auth.uid() = user_id);

-- Räknar upp ett anrop om användaren är under taket. Returnerar om anropet
-- tilläts och hur många som återstår i dag.
create or replace function public.larare_forbruka(p_user uuid, p_tak integer)
returns table (tillatet boolean, kvar integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dag date := (now() at time zone 'Europe/Stockholm')::date;
  v_anrop integer;
begin
  if p_user is null or p_tak is null or p_tak < 0 then
    raise exception 'ogiltiga argument';
  end if;

  insert into public.larare_anvandning (user_id, dag, anrop)
  values (p_user, v_dag, 0)
  on conflict (user_id, dag) do nothing;

  update public.larare_anvandning
     set anrop = anrop + 1
   where user_id = p_user and dag = v_dag and anrop < p_tak
  returning anrop into v_anrop;

  if v_anrop is null then
    return query select false, 0;
  else
    return query select true, p_tak - v_anrop;
  end if;
end;
$$;

revoke all on function public.larare_forbruka(uuid, integer) from public, anon, authenticated;
grant execute on function public.larare_forbruka(uuid, integer) to service_role;

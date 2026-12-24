-- Verifiering av 0045 (körs för hand i SQL-editorn efter db:push).
-- Varje block ska ge det som står i kommentaren. Inget här ändrar data varaktigt:
-- allt körs i en transaktion som rullas tillbaka.
begin;

-- 1. Ingen utan användarnamn har något annat visningsnamn än "Spelare".
select count(*) from public.player_profiles where username is null and display_name <> 'Spelare'; -- 0

-- 1b. Inte heller gamla matcher i Alla mot alla har kvar något annat namn.
select count(*) from public.ama_players where user_id is not null and display_name <> public.ama_player_name(user_id); -- 0

-- 2. Klienter får inte köra hjälpfunktionerna.
select has_function_privilege('authenticated', 'public.player_profiles_visningsnamn()', 'EXECUTE'); -- false
select has_function_privilege('authenticated', 'public.ama_player_name(uuid)', 'EXECUTE');          -- false

-- 3. Varken forumet, duellen eller Alla mot alla hämtar namnet från kontot, och
--    ett valt användarnamn syns som förut.
do $$
declare
  v_user uuid := (select id from auth.users where coalesce(raw_user_meta_data ->> 'name', '') <> '' limit 1);
  v_namn text;
begin
  if v_user is null then raise notice 'ingen användare med namn att testa med'; return; end if;
  perform set_config('request.jwt.claim.sub', v_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_user)::text, true);

  delete from public.player_profiles where user_id = v_user;
  if public.ama_player_name(v_user) <> 'Spelare' then raise exception 'Alla mot alla visar kontonamnet'; end if;
  perform public.duel_ensure_profile('Ett Riktigt Namn');
  perform public.forum_ensure_profile();
  select display_name into v_namn from public.player_profiles where user_id = v_user;
  if v_namn is distinct from 'Spelare' then raise exception 'visningsnamnet blev %', v_namn; end if;

  perform public.profile_set_username('test_' || left(replace(gen_random_uuid()::text, '-', ''), 12));
  select display_name into v_namn from public.player_profiles where user_id = v_user;
  if v_namn not like 'test\_%' then raise exception 'användarnamnet syns inte: %', v_namn; end if;
  raise notice 'ok: kontonamnet visas aldrig, det valda namnet visas';
end $$;

rollback;

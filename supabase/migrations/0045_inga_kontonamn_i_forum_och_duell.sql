-- 0045: Namnet från Google-kontot blir aldrig publikt av sig självt.
--
-- Fel: den som loggade in med Google och valde "Senare" i rutan för
-- användarnamn fick visningsnamnet "Spelare". Vid första foruminlägget bytte
-- forum_ensure_profile() (0013) ut det mot namnet i Google-kontot, alltså ofta
-- för- och efternamn. Forumet kan läsas utan inloggning, så namnet syntes för
-- alla utan att personen hade valt det. duel_join_queue(), duel_create_private()
-- och ama_player_name() hämtade samma namn när profilraden saknades, och
-- duel_ensure_profile() tog emot ett valfritt namn från klienten.
--
-- Nu:
--   * Visningsnamnet är alltid det valda användarnamnet, annars "Spelare". En
--     trigger på player_profiles håller det så, oavsett vilken funktion som
--     skriver raden.
--   * ama_player_name() läser inte längre kontots namn.
--   * Profiler utan användarnamn som redan har fått kontonamnet får "Spelare".
--     Valda användarnamn ändras inte.
--
-- Ingen RLS och inga rättigheter ändras. Migrationen kan köras flera gånger.
-- Test: supabase/manual/0045_inga_kontonamn_verify.sql.

create or replace function public.player_profiles_visningsnamn()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.display_name := coalesce(new.username, 'Spelare');
  return new;
end;
$$;

revoke all on function public.player_profiles_visningsnamn() from public, anon, authenticated;

drop trigger if exists player_profiles_visningsnamn on public.player_profiles;
create trigger player_profiles_visningsnamn
  before insert or update of display_name, username on public.player_profiles
  for each row
  execute function public.player_profiles_visningsnamn();

create or replace function public.ama_player_name(p_user uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select nullif(coalesce(pp.username, pp.display_name), '') from public.player_profiles pp where pp.user_id = p_user),
    'Spelare'
  );
$$;

update public.player_profiles
   set display_name = 'Spelare',
       updated_at = now()
 where username is null
   and display_name <> 'Spelare';

update public.ama_players
   set display_name = public.ama_player_name(user_id)
 where user_id is not null
   and display_name <> public.ama_player_name(user_id);

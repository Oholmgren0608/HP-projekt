"use server";

import { createAdminClient, verifyUser } from "@/lib/supabase/server";

const EXPERT_BUCKET = "expert-documents";
const AVATAR_BUCKET = "avatars";
/** Så många filer Storage lämnar ut och tar bort i ett anrop. */
const STORAGE_PAGE = 1000;

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;

/** Alla filer under en mapp, även i undermappar. */
async function listFiles(admin: Admin, bucket: string, folder: string): Promise<string[]> {
  const paths: string[] = [];
  for (let offset = 0; ; offset += STORAGE_PAGE) {
    const { data, error } = await admin.storage.from(bucket).list(folder, { limit: STORAGE_PAGE, offset });
    if (error) throw new Error(error.message);
    for (const entry of data) {
      const path = `${folder}/${entry.name}`;
      if (entry.id) paths.push(path);
      else paths.push(...(await listFiles(admin, bucket, path)));
    }
    if (data.length < STORAGE_PAGE) return paths;
  }
}

/** Tar bort användarens filer i bucketen, plus `known`. Kastar om något går fel. */
async function removeUserFiles(admin: Admin, bucket: string, userId: string, known: string[] = []) {
  const paths = [...new Set([...known, ...(await listFiles(admin, bucket, userId))])];
  for (let i = 0; i < paths.length; i += STORAGE_PAGE) {
    const { error } = await admin.storage.from(bucket).remove(paths.slice(i, i + STORAGE_PAGE));
    if (error) throw new Error(error.message);
  }
}

export type DeleteAccountResult =
  | { ok: true }
  | { ok: false; error: string };

/**
 * Raderar den inloggade användarens konto (inkl. alla relaterade rader).
 *
 * Användarens rader i public-schemat (user_state, player_profiles,
 * duel_matches.player_a/player_b, duel_answers, duel_queue,
 * duel_reviews.reviewer_id/target_user m.fl.) har ON DELETE CASCADE mot
 * auth.users, så `auth.admin.deleteUser` räcker för databasen. Foruminläggen
 * raderas inte utan anonymiseras (0030), så att andras svar finns kvar.
 * Filer i Storage (expertansökningarnas underlag och profilbilden) raderas först;
 * går det inte raderas inte kontot.
 */
export async function deleteAccount(
  accessToken: string,
): Promise<DeleteAccountResult> {
  const userId = await verifyUser(accessToken);
  if (!userId) return { ok: false, error: "NOT_AUTHENTICATED" };

  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "NOT_CONFIGURED" };

  // Expertansökningarnas underlag ligger i Storage, som inte följer med när
  // raderna i databasen raderas. Ta bort filerna först: både de som har en rad
  // och allt annat under användarens mapp.
  const { data: documents, error: listError } = await admin
    .from("expert_documents")
    .select("storage_path")
    .eq("user_id", userId);
  // Saknas tabellen (före migration 0029) finns inga rader att utgå från.
  if (listError && !["PGRST205", "42P01"].includes(listError.code ?? "")) {
    return { ok: false, error: listError.message };
  }
  try {
    await removeUserFiles(admin, EXPERT_BUCKET, userId, (documents ?? []).map((d) => d.storage_path));
    await removeUserFiles(admin, AVATAR_BUCKET, userId);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return { ok: false, error: error.message };

  return { ok: true };
}

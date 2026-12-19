import { createAdminClient, verifyUser } from "@/lib/supabase/server";
import { isLarareConfigured, streamLarare } from "@/lib/larare/claude";
import { validateLarareRequest } from "@/lib/larare/request";
import { larareDailyLimit } from "@/lib/larare/limits";

/**
 * AI-läraren (/larare). Kräver inloggning (Oscar 2026-12-19; blir en
 * premiumfunktion när prenumerationer finns). Varje anrop räknas mot ett
 * dagligt tak per användare i databasen (migration 0044) innan Claude anropas.
 * Svaret strömmas som NDJSON (en LarareEvent per rad).
 */
export const runtime = "nodejs";
export const maxDuration = 120;

function json(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status });
}

export async function POST(request: Request) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const userId = await verifyUser(token);
  if (!userId) return json(401, { error: "Logga in för att använda läraren." });

  const admin = createAdminClient();
  if (!admin || !isLarareConfigured()) return json(503, { error: "Läraren är inte konfigurerad." });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Ogiltigt anrop." });
  }
  const validated = validateLarareRequest(body);
  if (!validated.ok) return json(400, { error: validated.error });

  const limit = larareDailyLimit();
  const { data, error } = await admin.rpc("larare_forbruka", { p_user: userId, p_tak: limit });
  if (error || !data?.[0]) {
    console.error("[larare] kunde inte räkna användning", error?.message);
    return json(503, { error: "Läraren svarar inte just nu. Försök igen om en stund." });
  }
  if (!data[0].tillatet) {
    return json(429, {
      error: `Du har använt dagens ${limit} meddelanden till läraren. Taket nollställs vid midnatt.`,
      kvar: 0,
    });
  }
  const kvar = data[0].kvar;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for await (const event of streamLarare(validated.request, kvar)) {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

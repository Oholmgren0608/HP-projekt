"use client";

import { apiUrl, streamingFetch } from "@/lib/platform";
import { getSupabase } from "@/lib/supabase/client";
import type { LarareEvent, LarareRequest } from "./types";

export class LarareApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly kvar?: number,
  ) {
    super(message);
  }
}

async function accessToken(): Promise<string> {
  const supabase = getSupabase();
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  const t = data.session?.access_token;
  if (!t) throw new LarareApiError("Logga in för att använda Sherpan.", 401);
  return t;
}

/** Skickar samtalet till läraren och anropar `onEvent` för varje strömmad händelse. */
export async function askLarare(
  request: LarareRequest,
  onEvent: (event: LarareEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await streamingFetch(apiUrl("/api/larare"), {
    method: "POST",
    headers: { authorization: `Bearer ${await accessToken()}`, "content-type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; kvar?: number };
    throw new LarareApiError(body.error ?? "Sherpan svarar inte just nu.", res.status, body.kvar);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (line) onEvent(JSON.parse(line) as LarareEvent);
    }
  }
  const rest = buffer.trim();
  if (rest) onEvent(JSON.parse(rest) as LarareEvent);
}

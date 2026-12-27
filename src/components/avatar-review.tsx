"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, requireSupabase, type Database } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/auth-context";
import { LoginPanel } from "@/components/auth/login-panel";
import { avatarUrl } from "@/lib/avatar/store";
import { decideAvatar } from "@/app/admin/profilbilder/actions";

type QueueItem = Database["public"]["Functions"]["avatar_review_queue"]["Returns"][number];

/** Teamets granskningskö för profilbilder (rollerna admin och moderator). */
export function AvatarReview() {
  const { user, loading } = useAuth();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = requireSupabase();
    const { data: can } = await supabase.rpc("avatar_can_review", {});
    setAllowed(Boolean(can));
    if (!can) return;
    const { data, error: e } = await supabase.rpc("avatar_review_queue", {});
    if (e) setError(e.message);
    else setQueue(data ?? []);
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        if (!cancelled) await load();
      } catch {
        if (!cancelled) setAllowed(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, load]);

  async function decide(userId: string, decision: "approve" | "reject") {
    setBusy(userId);
    setError(null);
    const { data } = (await getSupabase()?.auth.getSession()) ?? { data: { session: null } };
    const r = await decideAvatar({ accessToken: data.session?.access_token ?? "", userId, decision });
    if (!r.ok) setError(r.error);
    await load();
    setBusy(null);
  }

  if (loading || (user && allowed === null)) {
    return <div className="kort h-40 animate-pulse" />;
  }
  if (!user) {
    return (
      <div className="mx-auto max-w-xl space-y-6 text-center">
        <h1 className="text-3xl font-semibold text-[var(--ink)] sm:text-4xl">Granska profilbilder</h1>
        <LoginPanel />
      </div>
    );
  }
  if (!allowed) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-3xl font-semibold text-[var(--ink)] sm:text-4xl">Sidan finns inte</h1>
        <p className="mt-2 text-[var(--ink-muted)]">Den här sidan är bara för teamet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      <div>
        <h1 className="text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
          Granska profilbilder
        </h1>
        <p className="mt-2 max-w-2xl text-[var(--ink-muted)]">
          Bilder som väntar på teamet (kontrollen svarade inte) och bilder som dolts efter tre rapporter. Varje beslut
          sparas i revisionsloggen.
        </p>
      </div>
      {error ? (
        <p className="rounded-lg border border-[var(--destructive)]/30 bg-[var(--coral-soft)] px-4 py-3 text-sm text-[var(--destructive)]" role="alert">
          {error}
        </p>
      ) : null}
      {queue.length === 0 ? (
        <p className="kort p-6 text-[var(--ink-muted)]">Inget att granska just nu.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {queue.map((item) => (
            <li key={item.user_id} className="kort flex gap-4 p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={avatarUrl(item.path)} alt={`Profilbild för ${item.display_name}`} width={256} height={256} className="size-24 shrink-0 rounded-full border border-[var(--line)] object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-[var(--ink)]">{item.display_name}</p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {item.status === "pending" ? "Väntar på teamet" : `Dold efter ${item.reports.length} rapporter`}
                </p>
                {item.reports.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-0.5 pl-4 text-sm text-[var(--ink-soft)]">
                    {item.reports.map((r, i) => (
                      <li key={i}>{r.reason}</li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy === item.user_id}
                    onClick={() => void decide(item.user_id, "approve")}
                    className="fjall-btn fjall-btn-sm"
                  >
                    Godkänn
                  </button>
                  <button
                    type="button"
                    disabled={busy === item.user_id}
                    onClick={() => void decide(item.user_id, "reject")}
                    className="fjall-btn fjall-btn-sm fjall-btn-danger"
                  >
                    Ta bort bilden
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

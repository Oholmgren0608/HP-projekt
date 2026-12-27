"use client";

import { useState } from "react";
import { useAuth } from "@/lib/supabase/auth-context";
import { SESSION_EXPIRED_KEY } from "@/lib/sync/storage-sync";
import { useHydrated } from "@/lib/use-hydrated";

function isExpired(): boolean {
  try {
    return localStorage.getItem(SESSION_EXPIRED_KEY) !== null;
  } catch {
    return false;
  }
}

/** Visas när sessionen har gått ut och kontots övning har lagts undan. */
export function SessionExpiredNotice() {
  const { user, loading } = useAuth();
  const hydrated = useHydrated();
  const [dismissed, setDismissed] = useState(false);

  if (!hydrated || loading || user || dismissed || !isExpired()) return null;

  function dismiss() {
    localStorage.removeItem(SESSION_EXPIRED_KEY);
    setDismissed(true);
  }

  return (
    <div
      role="status"
      className="kort mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-[var(--ink)]"
    >
      <p>Du har loggats ut. Logga in igen för att se din övning.</p>
      <button
        type="button"
        onClick={dismiss}
        className="fjall-btn fjall-btn-sm"
      >
        Stäng
      </button>
    </div>
  );
}

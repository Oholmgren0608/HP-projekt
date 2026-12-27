import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sidan finns inte",
};

export default function NotFound() {
  return (
    <div className="max-w-xl py-10">
      <p className="text-[13px] text-[var(--ink-muted)]">404</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl text-[var(--ink)]">Sidan finns inte</h1>
      <p className="mt-2 text-[var(--ink-muted)]">
        Länken kan vara fel eller gammal. Gå till översikten för att fortsätta plugga.
      </p>
      <Link
        href="/"
        className="fjall-btn fjall-btn-primary mt-6"
      >
        Till översikten
      </Link>
    </div>
  );
}

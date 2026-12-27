import { useId } from "react";
import { GoatBust } from "@/components/fjall/goat";

/**
 * HP Topps märke: fjällgeten på en blå ruta (Marcus, 2026-12-27). Färgerna kommer
 * från temat, så märket följer ljust och mörkt läge. Filerna i docs/logga/ och
 * src/app/ skrivs från samma teckning av `npm run logga`.
 * Dekorativt: namnet står bredvid.
 */
export function LogoMark({ className }: { className?: string }) {
  // Unikt id, eftersom sidomenyn och mobilens toppfält visar märket samtidigt.
  const clipId = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <clipPath id={clipId}>
          <rect width="64" height="64" rx="14" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="64" height="64" className="fill-primary" />
        <g transform={LOGO_PLACE}>
          <GoatBust />
        </g>
      </g>
    </svg>
  );
}

/** Var geten står i rutan på 64 × 64. */
export const LOGO_PLACE = "translate(2.8 14.5) scale(0.322)";

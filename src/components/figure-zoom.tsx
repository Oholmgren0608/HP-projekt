"use client";

import { useRef, useState } from "react";
import { X, ZoomIn, ZoomOut } from "lucide-react";

const STEPS = [1, 1.5, 2, 3, 4];

/**
 * Förstorar frågans bild på sidan i stället för i en ny flik, så att eleven inte
 * tappar frågan. Bilden rullas med fingret eller musen när den är förstorad.
 */
export function FigureZoom({ src, alt, children }: { src: string; alt: string; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStep(0);
          dialog.current?.showModal();
        }}
        aria-label={`Förstora: ${alt}`}
        className="group block max-w-full cursor-zoom-in text-left"
      >
        {children}
        <span className="mt-1.5 inline-flex min-h-6 items-center gap-1.5 text-sm font-semibold text-[var(--brand)] group-hover:underline">
          <ZoomIn className="size-4" aria-hidden />
          Förstora
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label={alt}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-[var(--paper)] p-0 text-[var(--ink)] backdrop:bg-black/60"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 border-b-2 border-[var(--line)] bg-card px-4 py-2" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                disabled={step === 0}
                aria-label="Zooma ut"
                className="fjall-btn fjall-btn-sm fjall-btn-icon"
              >
                <ZoomOut className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                disabled={step === STEPS.length - 1}
                aria-label="Zooma in"
                className="fjall-btn fjall-btn-sm fjall-btn-icon"
              >
                <ZoomIn className="size-5" aria-hidden />
              </button>
            </div>
            <button type="button" onClick={() => dialog.current?.close()} className="fjall-btn fjall-btn-sm">
              <X className="size-4" aria-hidden />
              Stäng
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto overscroll-contain p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- samma statiska bild som i frågan */}
            <img
              src={src}
              alt={alt}
              loading="lazy"
              className="mx-auto block h-auto max-w-none rounded-lg bg-white"
              style={{ width: `min(${STEPS[step] * 100}%, ${STEPS[step] * 1100}px)` }}
            />
          </div>
        </div>
      </dialog>
    </>
  );
}

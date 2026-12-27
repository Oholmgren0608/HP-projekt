"use client";

import { FigureZoom } from "@/components/figure-zoom";

/**
 * Renderar `question.figureUrl` som en bild när den finns (DTK-diagram,
 * formler m.m.). Vanlig <img> i stället för next/image: figure_url är en
 * godtycklig URL-sträng (Supabase Storage, men i teorin vilken host som
 * helst) och vi vill inte riskera att en host som inte står i remotePatterns
 * kraschar bygget/sidan. Därför stängs next/no-img-element av lokalt.
 *
 * Figurerna ur UHR:s prov (`/uhr/…`, utklippta ur provhäftet) visas i full
 * bredd – en DTK-sida har små tal som inte går att läsa i en liten ruta – och
 * kan förstoras på sidan (`FigureZoom`).
 */
export function QuestionFigure({
  question,
  position,
}: {
  /** Allt som behövs är bilden; spelpoolens frågor har inget facit på klienten. */
  question: { figureUrl?: string | null };
  /** 1-baserad position i frågesetet, används i alt-texten om frågenummer saknas. */
  position?: number;
}) {
  if (!question.figureUrl) return null;

  const alt = position !== undefined ? `Figur till fråga ${position}` : "Figur till fråga";

  if (question.figureUrl.startsWith("/uhr/")) {
    return (
      <figure>
        <FigureZoom src={question.figureUrl} alt={alt}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={question.figureUrl}
            alt={alt}
            loading="lazy"
            className="h-auto w-auto max-w-full rounded-lg border border-[var(--line)] bg-white dark:brightness-[0.92]"
          />
        </FigureZoom>
      </figure>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={question.figureUrl}
      alt={alt}
      loading="lazy"
      className="max-h-96 w-auto max-w-full rounded-lg border border-[var(--line)] bg-card object-contain"
    />
  );
}

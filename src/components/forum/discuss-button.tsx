"use client";

import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * "Behöver du hjälp?" - genväg från en rättad fråga till frågans diskussion.
 * Tråden skapas först när någon skriver, så knappen är alltid säker att trycka
 * på även om ingen har diskuterat frågan än.
 */
export function DiscussQuestionButton({
  questionId,
  className,
  label = "Behöver du hjälp?",
}: {
  questionId: string;
  className?: string;
  label?: string;
}) {
  return (
    <Link
      href={`/forum/fraga/${encodeURIComponent(questionId)}`}
      className={cn("fjall-btn fjall-btn-sm", className)}
    >
      <MessagesSquare size={14} aria-hidden />
      {label}
    </Link>
  );
}

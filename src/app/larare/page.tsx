import type { Metadata } from "next";
import { LarareApp } from "@/components/larare/larare-app";

export const metadata: Metadata = {
  title: "AI-läraren",
  description: "En AI-lärare för högskoleprovet som kartlägger vad du kan och undervisar ett steg i taget.",
};

export default function LararePage() {
  return <LarareApp />;
}

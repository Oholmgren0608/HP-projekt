import type { Metadata } from "next";
import { LarareApp } from "@/components/larare/larare-app";

export const metadata: Metadata = {
  title: "Sherpan",
  description: "Sherpan är din AI-lärare för högskoleprovet: den kartlägger vad du kan och undervisar ett steg i taget.",
};

export default function LararePage() {
  return <LarareApp />;
}

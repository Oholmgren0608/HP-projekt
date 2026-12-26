import type { Metadata } from "next";
import { DashboardHome } from "@/components/dashboard-home";

export const metadata: Metadata = {
  title: "Översikt",
  description:
    "Din personliga översikt: dagens uppdrag, repetition, poängprognos och vägen vidare i appen.",
};

export default function Home() {
  return <DashboardHome />;
}

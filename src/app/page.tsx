import type { Metadata } from "next";
import { DashboardHome } from "@/components/dashboard-home";

export const metadata: Metadata = {
  title: "Översikt",
  description:
    "Din personliga översikt: dagens uppdrag, repetition, fokusdelprov och poängprognos.",
};

export default function Home() {
  return <DashboardHome />;
}

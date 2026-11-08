import type { Metadata } from "next";
import TownSimulator from "@/components/town/TownSimulator";

export const metadata: Metadata = { title: "The town — The Receipt" };

export default function TownPage() {
  return <TownSimulator />;
}

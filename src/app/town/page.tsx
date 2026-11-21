import type { Metadata } from "next";
import PageTransition from "@/components/shell/PageTransition";
import TownSimulator from "@/components/town/TownSimulator";

export const metadata: Metadata = { title: "The town · The Receipt" };

export default function TownPage() {
  return (
    <PageTransition>
      <TownSimulator />
    </PageTransition>
  );
}

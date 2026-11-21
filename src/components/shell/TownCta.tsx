import Link from "next/link";
import { ViewTransition } from "react";
import { UI_COPY } from "@/content/ui";
import { GROUPS } from "@/lib/town/scenario";

const SEGMENT_BG: Record<string, string> = {
  hospital: "bg-group-hospital",
  school: "bg-group-school",
  farms: "bg-group-farms",
  personal: "bg-group-personal",
};

/**
 * Bridge from a receipt to the town simulator. Owner: agent 1.
 * Previews the town's budget bar at an even split; on navigation the mini bar morphs
 * into the town's real budget bar (shared view-transition name "budget-bar").
 */
export default function TownCta() {
  return (
    <Link
      href="/town"
      transitionTypes={["nav-forward"]}
      className="pressable group mt-2 block rounded-card bg-ink px-5 py-4 text-paper shadow-md hover:bg-[#2b2823]"
    >
      <span className="flex items-center justify-between gap-4">
        <span className="min-w-0">
          <span className="block text-eyebrow uppercase opacity-75">{UI_COPY.townCta.eyebrow}</span>
          <span className="mt-1 block text-headline">{UI_COPY.townCta.title}</span>
          <span className="mt-1 block text-callout opacity-80">{UI_COPY.townCta.subtitle}</span>
        </span>
        <span aria-hidden className="text-2xl transition-transform duration-200 group-hover:translate-x-1">
          →
        </span>
      </span>
      <span aria-hidden className="mt-3 flex items-center gap-3">
        <ViewTransition name="budget-bar">
          <span className="flex h-2.5 flex-1 gap-0.5 overflow-hidden rounded-full">
            {GROUPS.map((g) => (
              <span key={g.id} className={`flex-1 ${SEGMENT_BG[g.id]}`} />
            ))}
          </span>
        </ViewTransition>
        <span className="flex gap-1 text-base">
          {GROUPS.map((g) => (
            <span key={g.id}>{g.icon}</span>
          ))}
        </span>
      </span>
    </Link>
  );
}

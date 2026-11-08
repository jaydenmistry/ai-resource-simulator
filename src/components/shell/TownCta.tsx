import Link from "next/link";

/**
 * Bridge from a receipt to the town simulator. Owner: agent 1.
 * Agent 2 renders <TownCta /> directly under each receipt.
 */
export default function TownCta() {
  return (
    <Link
      href="/town"
      className="group mt-4 flex items-center justify-between gap-4 rounded-lg bg-ink px-5 py-4 text-paper hover:bg-accent"
    >
      <span>
        <span className="block text-sm uppercase tracking-wide opacity-80">Now imagine it&rsquo;s shared</span>
        <span className="block text-lg font-semibold">How would you spend a town&rsquo;s compute budget?</span>
      </span>
      <span aria-hidden className="text-2xl transition-transform group-hover:translate-x-1">→</span>
    </Link>
  );
}

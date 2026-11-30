/**
 * Everyday comparisons for receipt lines, using Google's own comparison basis
 * from methodology.ts (TV wattage, drop volume). Returns null when none applies.
 */
import { REFERENCES, type ReferenceValue } from "@/content/methodology";
import type { ReceiptLine } from "@/lib/types";

const REFS = REFERENCES as Record<string, ReferenceValue | undefined>;

function round(n: number): string {
  if (n >= 10) return Math.round(n).toLocaleString("en-US");
  return n.toLocaleString("en-US", { maximumSignificantDigits: 2 });
}

export function comparisonFor(line: ReceiptLine): string | null {
  if (line.value === null || line.kind === "provider_reported") return null;
  if (line.unit === "Wh" && REFS.tvWatts) {
    const seconds = (line.value * 3600) / REFS.tvWatts.value;
    const shown = round(seconds);
    return `about ${shown} ${shown === "1" ? "second" : "seconds"} of a ${REFS.tvWatts.value} W TV`;
  }
  if (line.unit === "mL" && REFS.dropMl) {
    const drops = line.value / REFS.dropMl.value;
    const shown = round(drops);
    return `about ${shown} ${shown === "1" ? "drop" : "drops"} of water`;
  }
  return null;
}

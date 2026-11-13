import type { EvidenceKind, ReceiptCategory, ReceiptLine } from "@/lib/types";

function num(n: number): string {
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 100) return Math.round(n).toLocaleString("en-US");
  if (abs >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
  return n.toLocaleString("en-US", { maximumSignificantDigits: 2 });
}

/** Central value with unit: "0.072 Wh", "146 tokens"; "" for qualitative lines. */
export function formatCentral(line: ReceiptLine): string {
  if (line.value === null) return "";
  return `${num(line.value)}${line.unit ? ` ${line.unit}` : ""}`;
}

/** Range as "low–high unit", or null when there is no distinct range. */
export function formatRange(line: ReceiptLine): string | null {
  const { low, high } = line;
  if (line.value === null || low === undefined || high === undefined || num(low) === num(high)) return null;
  return `${num(low)}–${num(high)}${line.unit ? ` ${line.unit}` : ""}`;
}

export const CATEGORY_ORDER: ReceiptCategory[] = ["usage", "electricity", "water", "minerals"];

export const CATEGORY_LABEL: Record<ReceiptCategory, string> = {
  usage: "Usage",
  electricity: "Electricity",
  water: "Water",
  minerals: "Minerals",
};

export function groupLines(lines: ReceiptLine[]): { category: ReceiptCategory; lines: ReceiptLine[] }[] {
  return CATEGORY_ORDER.map((category) => ({ category, lines: lines.filter((l) => l.category === category) })).filter(
    (g) => g.lines.length > 0,
  );
}

export const KIND_INFO: Record<EvidenceKind, { badge: string; legend: string }> = {
  provider_reported: { badge: "Reported", legend: "Reported by Google's API for this answer" },
  published_reference: { badge: "Published", legend: "A published figure for a different model or workload" },
  modelled_estimate: { badge: "Estimate", legend: "Our estimate from this answer's usage, shown as a range" },
  qualitative: { badge: "No number", legend: "Can't be measured per answer; here's what is known" },
};

/** Full class strings so Tailwind can see them. */
export const KIND_CLASSES: Record<EvidenceKind, { badge: string; edge: string }> = {
  provider_reported: { badge: "bg-kind-provider text-card", edge: "border-kind-provider" },
  published_reference: { badge: "bg-kind-reference text-card", edge: "border-kind-reference" },
  modelled_estimate: { badge: "bg-kind-modelled text-card", edge: "border-kind-modelled" },
  qualitative: { badge: "bg-kind-qualitative text-card", edge: "border-kind-qualitative" },
};

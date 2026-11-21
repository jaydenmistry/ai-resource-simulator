import { REFERENCES, type ReferenceValue } from "@/content/methodology";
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

export interface SummaryFigure {
  label: string;
  /** Central value as a ReceiptLine-like object so it can reuse the formatters. */
  line: ReceiptLine;
}

/**
 * Headline figures for the top of a receipt: estimated electricity, and total water
 * (on-site cooling + power-plant water). Built only from the receipt's own modelled lines;
 * returns [] if those lines are absent, so it never shows a number the receipt doesn't.
 */
export function receiptSummary(lines: ReceiptLine[]): SummaryFigure[] {
  const out: SummaryFigure[] = [];
  const modelled = lines.filter((l) => l.kind === "modelled_estimate" && l.value !== null);
  const energy = modelled.find((l) => l.category === "electricity" && l.unit === "Wh");
  if (energy) out.push({ label: "Electricity", line: energy });
  const water = modelled.filter((l) => l.category === "water" && l.unit === "mL");
  if (water.length > 0) {
    const sum = (k: "value" | "low" | "high") => water.reduce((a, l) => a + (l[k] ?? l.value ?? 0), 0);
    out.push({
      label: water.length > 1 ? "Water (cooling + power plants)" : "Water",
      line: {
        id: "water_total",
        category: "water",
        label: "Water",
        value: sum("value"),
        low: sum("low"),
        high: sum("high"),
        unit: "mL",
        kind: "modelled_estimate",
        note: "",
        sourceIds: [...new Set(water.flatMap((l) => l.sourceIds))],
      },
    });
  }
  return out;
}

export interface TotalTile {
  key: "tokens" | "electricity" | "water" | "minerals";
  label: string;
  kind: EvidenceKind;
  /** The line whose central value the tile shows; null for "no number" tiles. */
  line: ReceiptLine | null;
  /** Optional second label, e.g. "cooling + power plants". */
  detail?: string;
}

/**
 * The four always-visible totals: tokens (reported), electricity and water (estimates),
 * minerals (no number). Built only from the receipt's own lines; a tile is omitted if its
 * line is missing, so it never shows a number the receipt doesn't have.
 */
export function receiptTotals(lines: ReceiptLine[]): TotalTile[] {
  const tiles: TotalTile[] = [];
  const tokens = lines.find((l) => l.id === "tokens");
  if (tokens) tiles.push({ key: "tokens", label: "Tokens", kind: tokens.kind, line: tokens.value === null ? null : tokens });
  const [energy, water] = [
    receiptSummary(lines).find((f) => f.line.category === "electricity"),
    receiptSummary(lines).find((f) => f.line.category === "water"),
  ];
  if (energy) tiles.push({ key: "electricity", label: "Electricity", kind: energy.line.kind, line: energy.line });
  if (water) {
    const parts = lines.filter((l) => l.category === "water" && l.kind === "modelled_estimate").length;
    tiles.push({
      key: "water",
      label: "Water",
      kind: water.line.kind,
      line: water.line,
      ...(parts > 1 ? { detail: "cooling + power plants" } : {}),
    });
  }
  const minerals = lines.find((l) => l.category === "minerals");
  if (minerals) tiles.push({ key: "minerals", label: "Minerals", kind: minerals.kind, line: minerals.value === null ? null : minerals });
  return tiles;
}

/** Format a bare number the same way the receipt does (used by count-up frames). */
export function formatNumber(n: number): string {
  return num(n);
}

/**
 * The comparison amount for a tile, as a formatted string for UI_COPY's
 * tvComparison / dropsComparison. Same basis as lib/receipt/comparisons (Google's
 * TV wattage and drop volume from methodology.ts).
 */
export function comparisonAmount(line: ReceiptLine): { type: "tv" | "drops"; amount: string } | null {
  if (line.value === null || line.kind === "provider_reported") return null;
  const refs = REFERENCES as Record<string, ReferenceValue | undefined>;
  const round = (n: number) =>
    n >= 10 ? Math.round(n).toLocaleString("en-US") : n.toLocaleString("en-US", { maximumSignificantDigits: 2 });
  if (line.unit === "Wh" && refs.tvWatts) return { type: "tv", amount: round((line.value * 3600) / refs.tvWatts.value) };
  if (line.unit === "mL" && refs.dropMl) return { type: "drops", amount: round(line.value / refs.dropMl.value) };
  return null;
}

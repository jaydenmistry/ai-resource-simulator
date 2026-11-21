import { describe, expect, it } from "vitest";
import { computeReceipt } from "@/lib/receipt/compute";
import { formatNumber, receiptTotals } from "./format";

describe("receiptTotals", () => {
  const r = computeReceipt({ usage: { promptTokens: 40, outputTokens: 150, totalTokens: 190 }, model: "m" });
  const tiles = receiptTotals(r.lines);

  it("gives four tiles, one per evidence kind except published", () => {
    expect(tiles.map((t) => [t.key, t.kind])).toEqual([
      ["tokens", "provider_reported"],
      ["electricity", "modelled_estimate"],
      ["water", "modelled_estimate"],
      ["minerals", "qualitative"],
    ]);
  });

  it("uses the receipt's own values", () => {
    expect(tiles[0].line?.value).toBe(190);
    expect(tiles[1].line?.value).toBeCloseTo(0.072);
    const on = r.lines.find((l) => l.id === "water_onsite")!.value!;
    const off = r.lines.find((l) => l.id === "water_offsite")!.value!;
    expect(tiles[2].line?.value).toBeCloseTo(on + off);
    expect(tiles[2].detail).toBe("cooling + power plants");
    expect(tiles[3].line).toBeNull();
  });

  it("drops estimate tiles when there is no usage", () => {
    const empty = receiptTotals(computeReceipt({ usage: null, model: "m" }).lines);
    expect(empty.map((t) => t.key)).toEqual(["tokens", "minerals"]);
    expect(empty[0].line).toBeNull();
  });

  it("formats count-up frames like the receipt", () => {
    expect(formatNumber(0.0721)).toBe("0.072");
    expect(formatNumber(1234.4)).toBe("1,234");
  });
});

describe("comparisonAmount", async () => {
  const { comparisonAmount } = await import("./format");
  const { comparisonFor } = await import("@/lib/receipt/comparisons");
  const r = computeReceipt({ usage: { promptTokens: 1, outputTokens: 150, totalTokens: 151 }, model: "m" });
  it("matches the itemized comparison amounts", () => {
    const energy = r.lines.find((l) => l.id === "energy")!;
    expect(comparisonAmount(energy)).toEqual({ type: "tv", amount: "2.6" });
    expect(comparisonFor(energy)).toContain("2.6 seconds");
    const water = receiptTotals(r.lines).find((t) => t.key === "water")!.line!;
    expect(comparisonAmount(water)?.type).toBe("drops");
    expect(comparisonAmount(r.lines.find((l) => l.id === "tokens")!)).toBeNull();
  });
});

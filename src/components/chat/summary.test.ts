import { describe, expect, it } from "vitest";
import { computeReceipt } from "@/lib/receipt/compute";
import { receiptSummary } from "./format";

describe("receiptSummary", () => {
  it("sums on-site and off-site water and keeps the energy line as-is", () => {
    const r = computeReceipt({
      usage: { promptTokens: 100, outputTokens: 200, totalTokens: 300 },
      model: "test-model",
    });
    const energy = r.lines.find((l) => l.id === "energy")!;
    const on = r.lines.find((l) => l.id === "water_onsite")!;
    const off = r.lines.find((l) => l.id === "water_offsite")!;
    const [e, w] = receiptSummary(r.lines);
    expect(e.line).toBe(energy);
    expect(w.line.value).toBeCloseTo(on.value! + off.value!);
    expect(w.line.low).toBeCloseTo(on.low! + off.low!);
    expect(w.line.high).toBeCloseTo(on.high! + off.high!);
    expect(w.line.kind).toBe("modelled_estimate");
  });

  it("shows nothing when there is no usage to estimate from", () => {
    expect(receiptSummary([])).toEqual([]);
  });
});

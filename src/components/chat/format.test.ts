import { describe, expect, it } from "vitest";
import type { ReceiptLine } from "@/lib/types";
import { formatCentral, formatRange, groupLines } from "./format";

const base: ReceiptLine = { id: "x", category: "water", label: "", value: 0.24, unit: "Wh", kind: "modelled_estimate", note: "", sourceIds: [] };

describe("formatRange / formatCentral", () => {
  it("shows ranges as low–high unit", () => {
    expect(formatRange({ ...base, low: 0.1, high: 0.55 })).toBe("0.1–0.55 Wh");
  });
  it("uses 2 significant figures for small values", () => {
    expect(formatCentral({ ...base, value: 0.07776 })).toBe("0.078 Wh");
    expect(formatRange({ ...base, low: 0.0195, high: 0.276 })).toBe("0.02–0.28 Wh");
  });
  it("drops equal or missing ranges", () => {
    expect(formatRange({ ...base, low: 0.24, high: 0.24 })).toBeNull();
    expect(formatRange(base)).toBeNull();
  });
  it("formats token counts and qualitative lines", () => {
    expect(formatCentral({ ...base, value: 1234, unit: "tokens", kind: "provider_reported" })).toBe("1,234 tokens");
    expect(formatCentral({ ...base, value: null, unit: "", kind: "qualitative" })).toBe("");
  });
});

describe("groupLines", () => {
  it("orders categories and drops empty ones", () => {
    const g = groupLines([
      { ...base, id: "m", category: "minerals" },
      { ...base, id: "t", category: "usage" },
    ]);
    expect(g.map((x) => x.category)).toEqual(["usage", "minerals"]);
  });
});

import { describe, expect, it } from "vitest";
import type { ReceiptLine } from "@/lib/types";
import { formatLineValue, groupLines } from "./format";

const base: ReceiptLine = { id: "x", category: "water", label: "", value: 0.24, unit: "Wh", kind: "modelled_estimate", note: "", sourceIds: [] };

describe("formatLineValue", () => {
  it("shows ranges as low–high unit", () => {
    expect(formatLineValue({ ...base, low: 0.1, high: 0.55 })).toBe("0.1–0.55 Wh");
  });
  it("collapses equal ranges to one value", () => {
    expect(formatLineValue({ ...base, low: 0.24, high: 0.24 })).toBe("0.24 Wh");
  });
  it("formats token counts and qualitative lines", () => {
    expect(formatLineValue({ ...base, value: 1234, unit: "tokens", kind: "provider_reported" })).toBe("1,234 tokens");
    expect(formatLineValue({ ...base, value: null, unit: "", kind: "qualitative" })).toBe("");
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

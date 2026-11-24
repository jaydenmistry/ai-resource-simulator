import { describe, expect, it } from "vitest";
import { REFERENCES, RECEIPT_NOTES } from "./methodology";
import { SOURCES, getSource } from "./sources";
import { EXPLAINER } from "./explainer";
import { UI_COPY } from "./ui";

describe("content integrity", () => {
  it("every reference cites a known source", () => {
    for (const ref of Object.values(REFERENCES)) {
      expect(ref.sourceIds.length).toBeGreaterThan(0);
      for (const id of ref.sourceIds) expect(getSource(id), `${ref.id} -> ${id}`).toBeDefined();
    }
  });

  it("every explainer section cites known sources", () => {
    for (const s of EXPLAINER) for (const id of s.sourceIds ?? []) expect(getSource(id), id).toBeDefined();
  });

  it("source ids are unique", () => {
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
  });

  it("public source notes carry no internal instructions", () => {
    for (const s of SOURCES) {
      expect(s.notes ?? "", s.id).not.toMatch(/jayden|should (check|confirm)|not checked|swap in|describe it as/i);
    }
  });

  it("user-facing copy has no em dashes (house style)", () => {
    const strings = JSON.stringify([EXPLAINER, RECEIPT_NOTES, UI_COPY, SOURCES.map((s) => [s.supports, s.notes])]);
    expect(strings).not.toContain("\u2014");
    expect(UI_COPY.town.sliderValueText(25, "Sepsis early warning")).toBe("25 credits, Sepsis early warning off");
    expect(UI_COPY.receipt.dropsComparison("0.6")).toBe("Less than one drop");
    expect(UI_COPY.receipt.dropsComparison("1")).toBe("About 1 drop");
    expect(UI_COPY.receipt.tvComparison("2.6")).toBe("About 2.6 seconds of TV");
  });

  it("modelled ranges bracket their central value", () => {
    for (const ref of Object.values(REFERENCES)) {
      const r = ref as { low?: number; high?: number; value: number };
      if (r.low !== undefined) expect(r.low).toBeLessThanOrEqual(r.value);
      if (r.high !== undefined) expect(r.high).toBeGreaterThanOrEqual(r.value);
    }
  });

  it("has notes for every receipt line", () => {
    for (const id of ["tokens", "energy", "water_onsite", "water_offsite", "minerals", "reference"]) {
      expect(RECEIPT_NOTES[id]).toBeTruthy();
    }
  });

  it("factors reproduce Google's published median (sanity check)", () => {
    const n = 0.24 / REFERENCES.energyWhPerOutputToken.value; // implied tokens
    expect(Math.round(n)).toBe(500);
    expect(0.24 * REFERENCES.onsiteWaterMlPerWh.value).toBeCloseTo(0.26, 2);
  });
});

import { describe, expect, it } from "vitest";
import { SOURCES } from "@/content/sources";
import { METHODOLOGY_VERSION } from "@/content/methodology";
import type { ReceiptCategory, TokenUsage } from "@/lib/types";
import { computeReceipt } from "./compute";
import { exampleReceipt, EXAMPLE_USAGE } from "./example";
import { buildLines, type LineDef } from "./lines";

const usage: TokenUsage = { promptTokens: 20, outputTokens: 100, thoughtsTokens: 7, totalTokens: 127 };
const sourceIds = new Set(SOURCES.map((s) => s.id));

describe("computeReceipt", () => {
  const r = computeReceipt({ usage, model: "gemini-test", now: new Date("2026-11-28T12:00:00Z") });

  it("fills receipt metadata", () => {
    expect(r.model).toBe("gemini-test");
    expect(r.isExample).toBe(false);
    expect(r.usage).toEqual(usage);
    expect(r.methodologyVersion).toBe(METHODOLOGY_VERSION);
    expect(r.generatedAt).toBe("2026-11-28T12:00:00.000Z");
  });

  it("covers electricity, water (on-site and off-site separately) and minerals", () => {
    const cats = new Set<ReceiptCategory>(r.lines.map((l) => l.category));
    for (const c of ["usage", "electricity", "water", "minerals"] as const) expect(cats).toContain(c);
    const ids = r.lines.map((l) => l.id);
    expect(ids).toContain("water_onsite");
    expect(ids).toContain("water_offsite");
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("reports provider token counts including thinking tokens", () => {
    const t = r.lines.find((l) => l.id === "tokens")!;
    expect(t.kind).toBe("provider_reported");
    expect(t.value).toBe(127);
    expect(t.note).toContain("7 thinking");
  });

  it("gives every non-provider line sources that resolve in SOURCES", () => {
    for (const l of r.lines) {
      if (l.kind === "provider_reported") continue;
      expect(l.sourceIds.length, l.id).toBeGreaterThan(0);
      for (const id of l.sourceIds) expect(sourceIds.has(id), `${l.id} -> ${id}`).toBe(true);
    }
  });

  it("keeps ranges consistent and qualitative lines value-less", () => {
    for (const l of r.lines) {
      expect(l.note.length, l.id).toBeGreaterThan(0);
      if (l.kind === "qualitative") {
        expect(l.value).toBeNull();
        continue;
      }
      expect(typeof l.value).toBe("number");
      expect(Number.isFinite(l.value)).toBe(true);
      expect(l.unit.length).toBeGreaterThan(0);
      if (l.kind === "modelled_estimate") {
        expect(l.low, l.id).toBeDefined();
        expect(l.high, l.id).toBeDefined();
        expect(l.low!).toBeLessThanOrEqual(l.value!);
        expect(l.value!).toBeLessThanOrEqual(l.high!);
        expect(l.low!).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("still produces every category when usage is missing", () => {
    const empty = computeReceipt({ usage: null, model: "m" });
    expect(empty.lines.find((l) => l.id === "tokens")!.kind).toBe("qualitative");
    expect(empty.lines.map((l) => l.id)).toEqual(r.lines.map((l) => l.id));
  });
});

describe("buildLines", () => {
  it("is data-driven: custom definitions render without other code changes", () => {
    const defs: LineDef[] = [
      {
        id: "custom",
        category: "water",
        label: "Custom",
        build: ({ usage: u }) => ({
          value: (u?.outputTokens ?? 0) * 2,
          low: 1,
          high: 999,
          unit: "mL",
          kind: "modelled_estimate",
          sourceIds: ["google-2025-gemini-footprint"],
          note: "n",
        }),
      },
    ];
    expect(buildLines(usage, defs)).toEqual([
      { id: "custom", category: "water", label: "Custom", value: 200, low: 1, high: 999, unit: "mL", kind: "modelled_estimate", sourceIds: ["google-2025-gemini-footprint"], note: "n" },
    ]);
  });
});

describe("exampleReceipt", () => {
  it("is labeled as an example and uses the fixed usage", () => {
    const e = exampleReceipt("gemini-test");
    expect(e.isExample).toBe(true);
    expect(e.usage).toEqual(EXAMPLE_USAGE);
    expect(e.lines.find((l) => l.id === "tokens")!.value).toBe(EXAMPLE_USAGE.totalTokens);
  });
});

describe("methodology v1.0 formula", () => {
  const line = (u: TokenUsage, lineId: string) => computeReceipt({ usage: u, model: "m" }).lines.find((l) => l.id === lineId)!;
  const u150: TokenUsage = { promptTokens: 40, outputTokens: 150, totalTokens: 190 };

  it("matches the spec's worked example for 150 output tokens", () => {
    const e = line(u150, "energy");
    expect(e.value).toBeCloseTo(0.072, 6);
    expect(e.low).toBeCloseTo(0.015, 6);
    expect(e.high).toBeCloseTo(0.12, 6);
    const on = line(u150, "water_onsite");
    expect(on.value).toBeCloseTo(0.072 * 1.08, 6);
    expect(on.low).toBeCloseTo(0.015 * 1.08, 6);
    expect(on.high).toBeCloseTo(0.12 * 1.08, 6);
    const off = line(u150, "water_offsite");
    expect(off.value).toBeCloseTo(0.072 * 1.6, 6);
    expect(off.low).toBeCloseTo(0.015 * 1.3, 6);
    expect(off.high).toBeCloseTo(0.12 * 2.3, 6);
  });

  it("counts thinking tokens but not prompt tokens", () => {
    const withThoughts = line({ promptTokens: 999, outputTokens: 100, thoughtsTokens: 50, totalTokens: 1149 }, "energy");
    expect(withThoughts.value).toBeCloseTo(0.072, 6);
  });

  it("gives zeros for zero generated tokens", () => {
    const z = line({ promptTokens: 5, outputTokens: 0, totalTokens: 5 }, "water_offsite");
    expect([z.value, z.low, z.high]).toEqual([0, 0, 0]);
  });

  it("keeps the published reference as context with its own kind", () => {
    const r = line(u150, "reference");
    expect(r.kind).toBe("published_reference");
    expect(r.value).toBe(0.24);
    expect(r.unit).toBe("Wh");
  });

  it("minerals cite Crawford and Google", () => {
    expect(line(u150, "minerals").sourceIds).toEqual(["crawford-2021-atlas", "google-2025-gemini-footprint"]);
  });
});

describe("comparisonFor", () => {
  it("uses Google's TV and drop comparisons", async () => {
    const { comparisonFor } = await import("./comparisons");
    const lines = computeReceipt({ usage: { promptTokens: 1, outputTokens: 150, totalTokens: 151 }, model: "m" }).lines;
    expect(comparisonFor(lines.find((l) => l.id === "energy")!)).toBe("about 2.6 seconds of a 100 W TV");
    expect(comparisonFor(lines.find((l) => l.id === "water_offsite")!)).toBe("about 2.3 drops of water");
    expect(comparisonFor(lines.find((l) => l.id === "tokens")!)).toBeNull();
    expect(comparisonFor(lines.find((l) => l.id === "minerals")!)).toBeNull();
  });
});
describe("comparison plurals", () => {
  it("uses the singular when the shown number rounds to 1", async () => {
    const { comparisonFor } = await import("./comparisons");
    const base = { id: "x", category: "water" as const, label: "x", kind: "modelled_estimate" as const, note: "", sourceIds: [] };
    expect(comparisonFor({ ...base, value: 0.051, unit: "mL" })).toBe("about 1 drop of water");
    expect(comparisonFor({ ...base, value: 0.075, unit: "mL" })).toBe("about 1.5 drops of water");
    expect(comparisonFor({ ...base, category: "electricity", value: 0.0279, unit: "Wh" })).toBe("about 1 second of a 100 W TV");
  });
});


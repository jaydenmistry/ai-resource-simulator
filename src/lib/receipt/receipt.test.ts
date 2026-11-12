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

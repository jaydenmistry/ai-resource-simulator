import { describe, expect, it } from "vitest";
import { nearest, project, releaseVelocity, rubberband } from "./motion";

describe("project", () => {
  it("is zero with no velocity and grows with it", () => {
    expect(project(0)).toBe(0);
    expect(project(1000)).toBeCloseTo(499, 0);
    expect(project(-1000, 0.99)).toBeCloseTo(-99, 0);
  });
});

describe("rubberband", () => {
  it("follows less the further you pull and never passes dimension × constant", () => {
    const a = rubberband(50, 300);
    const b = rubberband(500, 300);
    expect(a).toBeLessThan(50);
    expect(b).toBeGreaterThan(a);
    expect(rubberband(1e9, 300)).toBeLessThan(300 * 0.55 + 1e-6);
    expect(rubberband(-50, 300)).toBeCloseTo(-a);
    expect(rubberband(10, 0)).toBe(0);
  });
});

describe("nearest", () => {
  it("picks the closest point", () => {
    expect(nearest(12, [0, 10, 20])).toBe(10);
    expect(nearest(16, [0, 10, 20])).toBe(20);
  });
});

describe("releaseVelocity", () => {
  it("uses only recent samples", () => {
    expect(releaseVelocity([{ t: 0, x: 0 }])).toBe(0);
    expect(releaseVelocity([{ t: 0, x: 0 }, { t: 50, x: 50 }, { t: 100, x: 100 }])).toBeCloseTo(1000);
    // A long pause then release: the old fast segment is outside the window.
    expect(releaseVelocity([{ t: 0, x: 0 }, { t: 10, x: 100 }, { t: 400, x: 100 }])).toBe(0);
  });
});

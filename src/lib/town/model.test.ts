import { describe, expect, it } from "vitest";
import { BUDGET, GROUPS, STEP, type GroupId } from "./scenario";
import {
  GROUP_IDS,
  activeUses,
  adjust,
  decreaseBlock,
  diffAllocations,
  getGroup,
  groupDemand,
  increaseBlock,
  initialAllocation,
  maxCredits,
  setCredits,
  wallFor,
  nextLoss,
  nextUnlock,
  remaining,
  totalAllocated,
  totalDemand,
  type Allocation,
} from "./model";

/** Small deterministic PRNG so the random-walk test is reproducible. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function expectValid(a: Allocation) {
  expect(totalAllocated(a)).toBeLessThanOrEqual(BUDGET);
  for (const id of GROUP_IDS) {
    expect(a[id]).toBeGreaterThanOrEqual(0);
    expect(a[id]).toBeLessThanOrEqual(groupDemand(getGroup(id)));
    expect(a[id] % STEP).toBe(0);
  }
}

const fill = (a: Allocation, id: GroupId) => adjust(a, id, 1000);

describe("scenario shape", () => {
  it("has four groups with 3–4 uses each", () => {
    expect(GROUPS).toHaveLength(4);
    for (const g of GROUPS) {
      expect(g.uses.length).toBeGreaterThanOrEqual(3);
      expect(g.uses.length).toBeLessThanOrEqual(4);
      for (const u of g.uses) expect(u.cost % STEP).toBe(0);
    }
  });

  it("asks for clearly more than the budget", () => {
    expect(totalDemand()).toBeGreaterThanOrEqual(150);
    expect(totalDemand()).toBeLessThanOrEqual(170);
  });

  it("use ids are unique", () => {
    const ids = GROUPS.flatMap((g) => g.uses.map((u) => u.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("initial allocation / reset", () => {
  it("starts at an even 25/25/25/25 split with nothing remaining", () => {
    const a = initialAllocation();
    for (const id of GROUP_IDS) expect(a[id]).toBe(25);
    expect(remaining(a)).toBe(0);
  });

  it("returns a fresh even split after any changes", () => {
    let a = initialAllocation();
    a = adjust(a, "personal", -15);
    a = adjust(a, "hospital", 15);
    expect(a).not.toEqual(initialAllocation());
    expect(initialAllocation()).toEqual({ hospital: 25, school: 25, farms: 25, personal: 25 });
  });

  it("the shortfall is visible at the start: some use is off in every group", () => {
    const a = initialAllocation();
    for (const g of GROUPS) expect(activeUses(g, a[g.id]).length).toBeLessThan(g.uses.length);
  });
});

describe("100-credit cap", () => {
  it("+ is blocked at 0 remaining and adjust does nothing", () => {
    const a = initialAllocation();
    expect(increaseBlock(a, "hospital")).toBe("budget");
    expect(adjust(a, "hospital", STEP)).toBe(a);
  });

  it("clamps a large increase to what is left", () => {
    const a = adjust(initialAllocation(), "personal", -10);
    const b = adjust(a, "hospital", 50);
    expect(b.hospital).toBe(35);
    expect(remaining(b)).toBe(0);
  });

  it("filling every group in turn never exceeds the budget", () => {
    let a: Allocation = { hospital: 0, school: 0, farms: 0, personal: 0 };
    for (const id of GROUP_IDS) a = fill(a, id);
    expect(totalAllocated(a)).toBe(BUDGET);
    expectValid(a);
  });

  it("no random sequence of operations can break the invariants", () => {
    const rand = mulberry32(2046);
    const deltas = [STEP, -STEP, 2 * STEP, -3 * STEP, 1000, -1000, 3, -7, 12, 0, NaN, Infinity];
    let a = initialAllocation();
    for (let i = 0; i < 20000; i++) {
      if (rand() < 0.01) a = initialAllocation();
      const id = GROUP_IDS[Math.floor(rand() * GROUP_IDS.length)];
      const delta = deltas[Math.floor(rand() * deltas.length)];
      a = adjust(a, id, delta);
      expectValid(a);
      expect(remaining(a)).toBeGreaterThanOrEqual(0);
      if (remaining(a) === 0) for (const g of GROUP_IDS) expect(increaseBlock(a, g)).not.toBeNull();
    }
  });

  it("caps a group at its own demand", () => {
    let a: Allocation = { hospital: 0, school: 0, farms: 0, personal: 0 };
    a = fill(a, "hospital");
    expect(a.hospital).toBe(groupDemand(getGroup("hospital")));
    expect(increaseBlock(a, "hospital")).toBe("full");
    expect(adjust(a, "hospital", STEP)).toBe(a);
  });
});

describe("0 floor", () => {
  it("never goes below 0", () => {
    let a = initialAllocation();
    a = adjust(a, "school", -1000);
    expect(a.school).toBe(0);
    expect(decreaseBlock(a, "school")).toBe("empty");
    expect(adjust(a, "school", -STEP)).toBe(a);
    expect(remaining(a)).toBe(25);
  });

  it("ignores invalid input", () => {
    const a = initialAllocation();
    expect(adjust(a, "school", NaN)).toBe(a);
    expect(adjust(a, "school", 4)).toBe(a);
    expect(adjust(a, "nope" as GroupId, -STEP)).toBe(a);
  });
});

describe("uses and unlocks", () => {
  it("unlocks uses in priority order at cumulative thresholds", () => {
    const hospital = getGroup("hospital");
    expect(activeUses(hospital, 0)).toEqual([]);
    expect(activeUses(hospital, 15).map((u) => u.id)).toEqual(["stroke-triage"]);
    expect(activeUses(hospital, 25).map((u) => u.id)).toEqual(["stroke-triage"]);
    expect(activeUses(hospital, 30).map((u) => u.id)).toEqual(["stroke-triage", "sepsis-warning"]);
    expect(nextUnlock(hospital, 25)).toEqual({ use: hospital.uses[1], needed: 5 });
    expect(nextUnlock(hospital, groupDemand(hospital))).toBeNull();
  });

  it("says what the next cut would switch off", () => {
    const hospital = getGroup("hospital");
    expect(nextLoss(hospital, 25)).toEqual({ use: hospital.uses[0], extra: 15 });
    expect(nextLoss(hospital, 15)).toEqual({ use: hospital.uses[0], extra: 5 });
    expect(nextLoss(hospital, 10)).toBeNull();
  });
});

describe("diffAllocations", () => {
  it("is empty when nothing changed", () => {
    expect(diffAllocations(initialAllocation(), initialAllocation())).toEqual([]);
  });

  it("shows gains and losses for both groups in a trade", () => {
    const start = initialAllocation();
    const next = adjust(adjust(start, "personal", -10), "hospital", 10);
    const diff = diffAllocations(start, next);
    expect(diff).toHaveLength(2);

    const hospital = diff.find((d) => d.id === "hospital")!;
    expect(hospital.delta).toBe(10);
    expect(hospital.gained.map((u) => u.id)).toEqual(["sepsis-warning"]);
    expect(hospital.lost).toEqual([]);

    const personal = diff.find((d) => d.id === "personal")!;
    expect(personal.delta).toBe(-10);
    expect(personal.gained).toEqual([]);
    expect(personal.lost.map((u) => u.id)).toEqual(["job-applications"]);
  });

  it("reports a changed group even when no use crossed a threshold", () => {
    const start = initialAllocation();
    const next = adjust(start, "hospital", -5);
    expect(diffAllocations(start, next)).toEqual([{ id: "hospital", delta: -5, gained: [], lost: [] }]);
  });

  it("lists several uses lost at once", () => {
    const start = initialAllocation();
    const next = adjust(start, "farms", -25);
    const farms = diffAllocations(start, next)[0];
    expect(farms.lost.map((u) => u.id)).toEqual(["drought-irrigation", "frost-alerts", "crop-disease"]);
  });
});

describe("setCredits", () => {
  it("rounds to the nearest step", () => {
    const a = adjust(initialAllocation(), "personal", -20);
    expect(setCredits(a, "hospital", 32.4).hospital).toBe(30);
    expect(setCredits(a, "hospital", 33).hospital).toBe(35);
  });

  it("clamps to what is left in the budget", () => {
    const a = adjust(initialAllocation(), "personal", -10);
    expect(maxCredits(a, "hospital")).toBe(35);
    const b = setCredits(a, "hospital", 1000);
    expect(b.hospital).toBe(35);
    expect(remaining(b)).toBe(0);
  });

  it("clamps to the group's demand and to 0", () => {
    let a: Allocation = { hospital: 0, school: 0, farms: 0, personal: 0 };
    a = setCredits(a, "school", 90);
    expect(a.school).toBe(groupDemand(getGroup("school")));
    expect(setCredits(a, "school", -40).school).toBe(0);
  });

  it("returns the same object when nothing changes or input is invalid", () => {
    const a = initialAllocation();
    expect(setCredits(a, "farms", 26)).toBe(a);
    expect(setCredits(a, "farms", 60)).toBe(a);
    expect(setCredits(a, "farms", NaN)).toBe(a);
    expect(setCredits(a, "nope" as GroupId, 10)).toBe(a);
  });

  it("no random sequence of slider values can break the invariants", () => {
    const rand = mulberry32(7);
    let a = initialAllocation();
    for (let i = 0; i < 20000; i++) {
      const id = GROUP_IDS[Math.floor(rand() * GROUP_IDS.length)];
      a = setCredits(a, id, rand() * 140 - 20);
      expectValid(a);
    }
  });
});

describe("wallFor", () => {
  it("names the wall a drag is pushing against", () => {
    const a = initialAllocation();
    expect(wallFor(a, "hospital", 30)).toBe("budget");
    expect(wallFor(a, "hospital", 20)).toBeNull();
    expect(wallFor(a, "hospital", -3)).toBe("empty");
    const b = adjust(a, "personal", -25);
    const c = setCredits(b, "school", 35);
    expect(wallFor(c, "school", 40)).toBe("full");
  });
});

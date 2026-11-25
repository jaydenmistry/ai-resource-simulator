/**
 * Pure budget logic for the town simulator. Owner: agent 3.
 * Invariants for any allocation produced here:
 *   - every group has >= 0 credits, a multiple of STEP, and at most its demand
 *   - the total never exceeds BUDGET
 */
import { BUDGET, GROUPS, STEP, type GroupId, type TownGroup, type TownUse } from "./scenario";

export type Allocation = Readonly<Record<GroupId, number>>;

export const GROUP_IDS: readonly GroupId[] = GROUPS.map((g) => g.id);

export function getGroup(id: GroupId): TownGroup {
  const group = GROUPS.find((g) => g.id === id);
  if (!group) throw new Error(`Unknown town group: ${id}`);
  return group;
}

/** Credits a group needs to fund every use it asked for. */
export function groupDemand(group: TownGroup): number {
  return group.uses.reduce((sum, use) => sum + use.cost, 0);
}

export function totalDemand(groups: readonly TownGroup[] = GROUPS): number {
  return groups.reduce((sum, g) => sum + groupDemand(g), 0);
}

/** Credits at which each use switches on (cumulative cost in priority order). */
export function thresholds(group: TownGroup): { use: TownUse; threshold: number }[] {
  let running = 0;
  return group.uses.map((use) => {
    running += use.cost;
    return { use, threshold: running };
  });
}

/** The even starting split: BUDGET divided equally, rounded down to STEP. */
export function initialAllocation(): Allocation {
  const share = Math.floor(BUDGET / GROUP_IDS.length / STEP) * STEP;
  return Object.fromEntries(GROUP_IDS.map((id) => [id, share])) as Record<GroupId, number>;
}

export function totalAllocated(a: Allocation): number {
  return GROUP_IDS.reduce((sum, id) => sum + a[id], 0);
}

export function remaining(a: Allocation): number {
  return BUDGET - totalAllocated(a);
}

export type IncreaseBlock = "budget" | "full" | null;
export type DecreaseBlock = "empty" | null;

/** Why "+" is disabled for this group, or null if it can go up. */
export function increaseBlock(a: Allocation, id: GroupId): IncreaseBlock {
  if (a[id] >= groupDemand(getGroup(id))) return "full";
  if (remaining(a) < STEP) return "budget";
  return null;
}

/** Why "−" is disabled for this group, or null if it can go down. */
export function decreaseBlock(a: Allocation, id: GroupId): DecreaseBlock {
  return a[id] < STEP ? "empty" : null;
}

/**
 * Move credits into (delta > 0) or out of (delta < 0) one group.
 * The change is snapped to whole STEPs and clamped so the result stays valid:
 * never below 0, never above the group's demand, never past the budget.
 * Invalid input (unknown group, non-finite delta) returns the allocation unchanged.
 */
export function adjust(a: Allocation, id: GroupId, delta: number): Allocation {
  if (!GROUP_IDS.includes(id) || !Number.isFinite(delta)) return a;
  const steps = Math.trunc(delta / STEP);
  if (steps === 0) return a;

  const current = a[id];
  const ceiling = Math.min(groupDemand(getGroup(id)), current + Math.max(0, remaining(a)));
  const target = Math.min(ceiling, Math.max(0, current + steps * STEP));
  const next = Math.floor(target / STEP) * STEP;
  if (next === current) return a;
  return { ...a, [id]: next };
}

/** The most this group can hold right now: its demand, or what it has plus what's left, whichever is lower. */
export function maxCredits(a: Allocation, id: GroupId): number {
  return Math.min(groupDemand(getGroup(id)), a[id] + Math.max(0, remaining(a)));
}

/**
 * Set one group's credits directly (slider). Rounds to the nearest STEP, then clamps to
 * [0, maxCredits]. Invalid input (unknown group, non-finite value) returns the allocation unchanged.
 */
export function setCredits(a: Allocation, id: GroupId, value: number): Allocation {
  if (!GROUP_IDS.includes(id) || !Number.isFinite(value)) return a;
  const snapped = Math.round(value / STEP) * STEP;
  const next = Math.min(maxCredits(a, id), Math.max(0, snapped));
  return next === a[id] ? a : { ...a, [id]: next };
}

/** Which wall a raw (unclamped) slider value is pushing against, if any. */
export type Wall = "budget" | "full" | "empty" | null;
export function wallFor(a: Allocation, id: GroupId, raw: number): Wall {
  if (raw < 0) return "empty";
  const demand = groupDemand(getGroup(id));
  const max = maxCredits(a, id);
  if (raw > max) return max < demand ? "budget" : "full";
  return null;
}

export function isUseOn(group: TownGroup, useId: string, credits: number): boolean {
  const entry = thresholds(group).find((t) => t.use.id === useId);
  return entry !== undefined && credits >= entry.threshold;
}

export function activeUses(group: TownGroup, credits: number): TownUse[] {
  return thresholds(group)
    .filter((t) => credits >= t.threshold)
    .map((t) => t.use);
}

/** The next use to unlock and how many more credits it needs, or null if all are on. */
export function nextUnlock(group: TownGroup, credits: number): { use: TownUse; needed: number } | null {
  const next = thresholds(group).find((t) => credits < t.threshold);
  return next ? { use: next.use, needed: next.threshold - credits } : null;
}

/** The next use to switch off if credits keep falling, and how many more credits that takes. */
export function nextLoss(group: TownGroup, credits: number): { use: TownUse; extra: number } | null {
  const last = thresholds(group)
    .filter((t) => credits >= t.threshold)
    .at(-1);
  return last ? { use: last.use, extra: credits - last.threshold + STEP } : null;
}

export interface GroupDiff {
  id: GroupId;
  delta: number;
  gained: TownUse[];
  lost: TownUse[];
}

/** Per-group changes from `prev` to `next`, only for groups whose credits changed. */
export function diffAllocations(prev: Allocation, next: Allocation): GroupDiff[] {
  return GROUP_IDS.flatMap((id) => {
    const delta = next[id] - prev[id];
    if (delta === 0) return [];
    const group = getGroup(id);
    const before = new Set(activeUses(group, prev[id]).map((u) => u.id));
    const after = new Set(activeUses(group, next[id]).map((u) => u.id));
    return [
      {
        id,
        delta,
        gained: group.uses.filter((u) => after.has(u.id) && !before.has(u.id)),
        lost: group.uses.filter((u) => before.has(u.id) && !after.has(u.id)),
      },
    ];
  });
}

"use client";

import { useEffect, useRef, useState } from "react";
import { UI_COPY } from "@/content/ui";
import { BUDGET, COPY, GROUPS, STEP, type GroupId } from "@/lib/town/scenario";
import { readSession, writeSession } from "@/lib/sessionState";
import {
  adjust,
  diffAllocations,
  groupDemand,
  initialAllocation,
  remaining,
  setCredits,
  totalDemand,
  type Allocation,
  type Wall,
} from "@/lib/town/model";
import BudgetBar from "./BudgetBar";
import ChangeList from "./ChangeList";
import ChangeSheet from "./ChangeSheet";
import GroupCard from "./GroupCard";
import LastMove from "./LastMove";

const DEMAND = totalDemand();
const START = initialAllocation();
const BUDGET_REASON = "town-budget-reason";
/** How long the budget-wall caution stays up after the push. */
const WALL_MS = 4000;

const STORE_KEY = "receipt.town.v1";

/** A stored split is used only if it's one the controls could have produced. */
function isValidAllocation(v: unknown): v is Allocation {
  if (!v || typeof v !== "object") return false;
  const a = v as Record<string, unknown>;
  let total = 0;
  for (const g of GROUPS) {
    const n = a[g.id];
    if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n % STEP !== 0 || n > groupDemand(g)) return false;
    total += n;
  }
  return Object.keys(a).length === GROUPS.length && total <= BUDGET;
}

/** Short buzz on Android for the two moments that matter: a use turning off, and the budget wall. */
function buzz() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(10);
}

/** One-screen, one-round town compute-budget simulator. Rendered by src/app/town/page.tsx. */
export default function TownSimulator() {
  const [allocation, setAllocation] = useState<Allocation>(START);
  /** Allocation before the current move (a step, a key press, or a whole drag), and which group moved. */
  const [moveBase, setMoveBase] = useState<Allocation>(START);
  const [moveGroup, setMoveGroup] = useState<GroupId | null>(null);
  const [wall, setWall] = useState<Wall>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const [touched, setTouched] = useState(false);
  // Pointer events can arrive faster than renders; read and write the latest allocation here.
  const current = useRef<Allocation>(START);
  const wallTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (wallTimer.current) clearTimeout(wallTimer.current);
  }, []);

  // Keep this tab's split when the visitor leaves the town and comes back.
  const restored = useRef(false);
  useEffect(() => {
    const saved = readSession(STORE_KEY, isValidAllocation);
    if (saved && saved !== START) {
      current.current = saved;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from sessionStorage
      setAllocation(saved);
    }
    restored.current = true;
  }, []);
  useEffect(() => {
    if (restored.current) writeSession(STORE_KEY, allocation);
  }, [allocation]);

  const left = remaining(allocation);
  const diffs = diffAllocations(START, allocation);
  const lastMove = moveGroup ? (diffAllocations(moveBase, allocation).find((d) => d.id === moveGroup) ?? null) : null;

  function apply(id: GroupId, next: Allocation, gestureStart: boolean) {
    const prev = current.current;
    if (next === prev) return;
    if (gestureStart || moveGroup !== id) {
      setMoveBase(prev);
      setMoveGroup(id);
    }
    if (diffAllocations(prev, next).some((d) => d.lost.length > 0)) buzz();
    current.current = next;
    setAllocation(next);
    setTouched(true);
    setWall(null);
  }

  function hitWall(w: Wall) {
    if (!w) return; // the caution fades on its own timer, so it can be read after release
    setWall(w);
    setPulseKey((k) => k + 1);
    setTouched(true);
    if (w === "budget") buzz();
    if (wallTimer.current) clearTimeout(wallTimer.current);
    wallTimer.current = setTimeout(() => setWall(null), WALL_MS);
  }

  function reset() {
    current.current = START;
    setAllocation(START);
    setMoveBase(START);
    setMoveGroup(null);
    setWall(null);
  }

  const hint = !touched ? UI_COPY.town.dragHint : left > 0 ? COPY.unspent(left) : null;

  return (
    // On wide screens (projector) break out of the layout's max width so cards and sidebar fit side by side.
    <div className="relative pb-28 lg:pb-0 xl:left-1/2 xl:w-[min(calc(100vw-3rem),100rem)] xl:-translate-x-1/2">
      <header className="mb-3">
        <p className="inline-block rounded-full border border-line bg-card px-2.5 py-0.5 text-eyebrow uppercase text-muted">
          {COPY.fictionalBadge}
        </p>
        <h1 className="mt-2 text-title text-balance">{COPY.framing(DEMAND)}</h1>
        <p className="mt-1.5 max-w-3xl text-callout text-muted">{COPY.why}</p>
      </header>

      <BudgetBar
        allocation={allocation}
        left={left}
        wall={wall}
        pulseKey={pulseKey}
        hint={hint}
        reasonId={BUDGET_REASON}
        onReset={reset}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div role="group" aria-label={COPY.groupsLabel} className="grid min-w-0 gap-4 md:grid-cols-2">
          {GROUPS.map((g) => (
            <GroupCard
              key={g.id}
              group={g}
              allocation={allocation}
              lastMove={lastMove?.id === g.id ? lastMove : null}
              budgetReasonId={BUDGET_REASON}
              onStep={(delta) => apply(g.id, adjust(current.current, g.id, delta), true)}
              onSet={(value, gestureStart) => apply(g.id, setCredits(current.current, g.id, value), gestureStart)}
              onWall={hitWall}
            />
          ))}
        </div>

        <aside className="hidden self-start lg:sticky lg:top-[calc(var(--header-h,0px)+6.5rem)] lg:block lg:max-h-[calc(100dvh-var(--header-h,0px)-7.5rem)] lg:overflow-y-auto">
          <section aria-labelledby="town-changes-title" className="rounded-card border border-line bg-card p-4 shadow-sm">
            <div aria-live="polite" className="empty:hidden mb-3 border-b border-line pb-3 text-callout leading-snug">
              {lastMove && <LastMove move={lastMove} allocation={allocation} />}
            </div>
            <ChangeList
              diffs={diffs}
              allocation={allocation}
              lastMoveId={lastMove?.id ?? null}
              titleId="town-changes-title"
            />
          </section>
        </aside>
      </div>

      <ChangeSheet diffs={diffs} allocation={allocation} lastMove={lastMove} left={left} />
    </div>
  );
}

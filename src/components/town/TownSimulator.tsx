"use client";

import { useState } from "react";
import { COPY, GROUPS, type GroupId } from "@/lib/town/scenario";
import {
  adjust,
  diffAllocations,
  initialAllocation,
  remaining,
  totalDemand,
  type Allocation,
  type GroupDiff,
} from "@/lib/town/model";
import BudgetCounter from "./BudgetCounter";
import ChangePanel from "./ChangePanel";
import GroupCard from "./GroupCard";

const DEMAND = totalDemand();
const START = initialAllocation();
const REASON_COMPACT = "town-budget-reason-compact";
const REASON_FULL = "town-budget-reason";

/** One-screen, one-round town compute-budget simulator. Rendered by src/app/town/page.tsx. */
export default function TownSimulator() {
  const [allocation, setAllocation] = useState<Allocation>(START);
  const [lastMove, setLastMove] = useState<GroupDiff | null>(null);

  const left = remaining(allocation);
  const diffs = diffAllocations(START, allocation);

  function move(id: GroupId, delta: number) {
    const next = adjust(allocation, id, delta);
    if (next === allocation) return;
    setAllocation(next);
    setLastMove(diffAllocations(allocation, next)[0] ?? null);
  }

  function reset() {
    setAllocation(START);
    setLastMove(null);
  }

  const counterProps = { left, demand: DEMAND, lastMove, allocation, onReset: reset };

  return (
    // On wide screens (projector) break out of the layout's max-w-5xl so the cards and panel fit side by side.
    <div className="relative xl:left-1/2 xl:w-[min(calc(100vw-3rem),100rem)] xl:-translate-x-1/2">
      <header className="mb-4">
        <p className="inline-block rounded border border-line bg-card px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-muted">
          {COPY.fictionalBadge}
        </p>
        <h1 className="mt-2 text-2xl font-bold leading-tight text-balance sm:text-3xl xl:text-4xl">
          {COPY.framing(DEMAND)}
        </h1>
        <p className="mt-1.5 max-w-3xl text-base text-muted sm:text-lg">{COPY.why}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0">
          <div className="sticky top-2 z-10 mb-4 lg:hidden">
            <BudgetCounter {...counterProps} reasonId={REASON_COMPACT} compact />
          </div>
          <div role="group" aria-label={COPY.groupsLabel} className="grid gap-4 md:grid-cols-2">
            {GROUPS.map((g) => (
              <GroupCard
                key={g.id}
                group={g}
                allocation={allocation}
                lastMove={lastMove?.id === g.id ? lastMove : null}
                budgetReasonIds={`${REASON_COMPACT} ${REASON_FULL}`}
                onAdjust={(delta) => move(g.id, delta)}
              />
            ))}
          </div>
        </div>

        <aside className="flex flex-col gap-4 self-start lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
          <div className="hidden lg:block">
            <BudgetCounter {...counterProps} reasonId={REASON_FULL} />
          </div>
          <ChangePanel diffs={diffs} allocation={allocation} lastMoveId={lastMove?.id ?? null} />
        </aside>
      </div>
    </div>
  );
}

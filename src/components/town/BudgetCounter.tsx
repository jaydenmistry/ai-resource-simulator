"use client";

import { COPY } from "@/lib/town/scenario";
import { getGroup, nextLoss, nextUnlock, type Allocation, type GroupDiff } from "@/lib/town/model";
import { DeltaChip } from "./ChangePanel";

/** The always-visible credits counter: one row (number, "of 100 left", Reset), one helper line, the last move. */
export default function BudgetCounter({
  left,
  lastMove,
  allocation,
  reasonId,
  floating,
  onReset,
}: {
  left: number;
  lastMove: GroupDiff | null;
  allocation: Allocation;
  reasonId: string;
  /** Sticky over the cards on phones: add a shadow so it reads as floating. */
  floating?: boolean;
  onReset: () => void;
}) {
  return (
    <div className={`rounded-xl border-2 border-ink bg-card px-4 py-3 ${floating ? "shadow-md" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-baseline gap-2 whitespace-nowrap">
          <span className={`text-5xl font-black leading-none tabular-nums ${left > 0 ? "text-warn" : "text-ink"}`}>
            {left}
          </span>
          <span className="text-lg font-semibold">{COPY.remainingLabel}</span>
        </p>
        <button
          type="button"
          onClick={onReset}
          aria-label={COPY.resetLabel}
          className="min-h-11 shrink-0 rounded-lg border-2 border-line px-3 text-sm font-semibold text-ink hover:border-ink"
        >
          {COPY.reset}
        </button>
      </div>

      <p id={reasonId} className={`mt-1 text-sm font-medium ${left > 0 ? "text-warn" : "text-muted"}`}>
        {left > 0 ? COPY.unspent(left) : COPY.allSpent}
      </p>

      <div aria-live="polite" className="mt-1.5 border-t border-line pt-1.5 text-base leading-snug empty:hidden">
        {lastMove && <LastMove move={lastMove} allocation={allocation} />}
      </div>
    </div>
  );
}

function quietMove(move: GroupDiff, credits: number): string {
  const group = getGroup(move.id);
  const none = COPY.lastMoveNone(group.name, move.delta > 0 ? "+" : "−");
  if (move.delta > 0) {
    const next = nextUnlock(group, credits);
    return `${none} ${next ? COPY.lastMoveNextOn(next.needed, next.use.label) : COPY.allOn}`;
  }
  const loss = nextLoss(group, credits);
  return `${none} ${loss ? COPY.lastMoveNextOff(loss.extra, loss.use.label) : COPY.lastMoveNothingOn}`;
}

function LastMove({ move, allocation }: { move: GroupDiff; allocation: Allocation }) {
  const group = getGroup(move.id);
  const changed = [
    ...move.gained.map((u) => ({ u, on: true })),
    ...move.lost.map((u) => ({ u, on: false })),
  ];
  return (
    <p>
      <span className="font-bold">{COPY.lastMoveTitle}: </span>
      {changed.length === 0 ? (
        <span>{quietMove(move, allocation[move.id])}</span>
      ) : (
        <>
          <span className="font-semibold">
            {group.name} <DeltaChip delta={move.delta} />
          </span>{" "}
          →{" "}
          {changed.map(({ u, on }, i) => (
            <span key={u.id} className={on ? "text-good" : "text-bad"}>
              {i > 0 && " "}
              <span aria-hidden>{on ? "✓ " : "✕ "}</span>
              {on ? u.onText : u.offText}
            </span>
          ))}
        </>
      )}
    </p>
  );
}

"use client";

import { COPY } from "@/lib/town/scenario";
import { getGroup, nextLoss, nextUnlock, type Allocation, type GroupDiff } from "@/lib/town/model";
import { DeltaChip } from "./ChangePanel";

/** The always-visible "credits remaining" counter, reset button, and the last move in one line. */
export default function BudgetCounter({
  left,
  demand,
  lastMove,
  allocation,
  reasonId,
  compact,
  onReset,
}: {
  left: number;
  demand: number;
  lastMove: GroupDiff | null;
  allocation: Allocation;
  reasonId: string;
  compact?: boolean;
  onReset: () => void;
}) {
  return (
    <div className={`rounded-xl border-2 border-ink bg-card ${compact ? "p-3 shadow-md" : "p-4"}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-baseline gap-2">
          <span
            className={`font-black leading-none tabular-nums ${compact ? "text-5xl" : "text-7xl"} ${
              left > 0 ? "text-warn" : "text-ink"
            }`}
          >
            {left}
          </span>
          <span className={`font-semibold leading-tight ${compact ? "text-base" : "text-lg"}`}>
            {COPY.remainingLabel}
            <span className="block text-sm font-normal text-muted">{COPY.remainingOf}</span>
          </span>
        </p>
        <button
          type="button"
          onClick={onReset}
          className="min-h-12 rounded-lg border-2 border-line px-3 text-sm font-semibold text-ink hover:border-ink"
        >
          {COPY.reset}
        </button>
      </div>

      <p id={reasonId} className={`mt-2 text-sm font-medium ${left > 0 ? "text-warn" : "text-muted"}`}>
        {left > 0 ? COPY.unspent(left) : COPY.allSpent}
      </p>
      {!compact && <p className="mt-1 text-sm text-muted">{COPY.shortfall(demand)}</p>}

      <div aria-live="polite" className="mt-2 min-h-6 border-t border-line pt-2 text-base leading-snug">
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

"use client";

import { COPY } from "@/lib/town/scenario";
import { getGroup, nextLoss, nextUnlock, type Allocation, type GroupDiff } from "@/lib/town/model";

/** Signed credit change as a chip: + on green, − on red, with the sign so it never relies on color. */
export function DeltaChip({ delta }: { delta: number }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-sm font-bold tabular-nums text-accent-ink ${
        delta > 0 ? "bg-good" : "bg-bad"
      }`}
    >
      {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
    </span>
  );
}

function quietMove(move: GroupDiff, credits: number): string {
  const group = getGroup(move.id);
  const none = COPY.lastMoveNoneBy(group.name, move.delta);
  if (move.delta > 0) {
    const next = nextUnlock(group, credits);
    return `${none} ${next ? COPY.lastMoveNextOn(next.needed, next.use.label) : COPY.allOn}`;
  }
  const loss = nextLoss(group, credits);
  return `${none} ${loss ? COPY.lastMoveNextOff(loss.extra, loss.use.label) : COPY.lastMoveNothingOn}`;
}

/** "Just now: Hospital +10 → ✓ …": what the latest move (or drag) did. */
export default function LastMove({
  move,
  allocation,
  className = "",
}: {
  move: GroupDiff;
  allocation: Allocation;
  className?: string;
}) {
  const group = getGroup(move.id);
  const changed = [...move.gained.map((u) => ({ u, on: true })), ...move.lost.map((u) => ({ u, on: false }))];
  return (
    <p className={className}>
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

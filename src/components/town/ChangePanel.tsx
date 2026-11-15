"use client";

import { COPY } from "@/lib/town/scenario";
import { getGroup, nextUnlock, type Allocation, type GroupDiff } from "@/lib/town/model";

/** "What changed from the even split": every group whose credits moved, with uses gained and lost. */
export default function ChangePanel({
  diffs,
  allocation,
  lastMoveId,
}: {
  diffs: GroupDiff[];
  allocation: Allocation;
  lastMoveId: string | null;
}) {
  return (
    <section aria-labelledby="town-changes-title" className="rounded-xl border-2 border-ink bg-card px-4 py-3">
      <h2 id="town-changes-title" className="text-lg font-bold">
        {COPY.changesTitle}
      </h2>
      {diffs.length === 0 ? (
        <p className="mt-2 text-base text-muted">{COPY.changesEmpty}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {diffs.map((d) => {
            const group = getGroup(d.id);
            const next = nextUnlock(group, allocation[d.id]);
            return (
              <li
                key={d.id}
                className={`rounded-lg border-l-4 pl-3 ${d.delta > 0 ? "border-good" : "border-bad"} ${
                  lastMoveId === d.id ? "bg-paper" : ""
                }`}
              >
                <div className="flex items-center gap-2 text-base font-bold">
                  <span aria-hidden>{group.icon}</span>
                  {group.name}
                  <DeltaChip delta={d.delta} />
                </div>
                <ul className="mt-1 flex flex-col gap-1 text-base leading-snug">
                  {d.gained.map((u) => (
                    <li key={u.id} className="text-good">
                      <span aria-hidden className="font-bold">
                        ✓{" "}
                      </span>
                      <span className="font-semibold">{u.label} {COPY.on}:</span> {u.onText}
                    </li>
                  ))}
                  {d.lost.map((u) => (
                    <li key={u.id} className="text-bad">
                      <span aria-hidden className="font-bold">
                        ✕{" "}
                      </span>
                      <span className="font-semibold">{u.label} {COPY.off}:</span> {u.offText}
                    </li>
                  ))}
                  {d.gained.length === 0 && d.lost.length === 0 && (
                    <li className="text-muted">
                      {d.delta > 0 && next ? COPY.noUseChanged(next.needed, next.use.label) : COPY.noUseChangedLoss}
                    </li>
                  )}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 border-t border-line pt-2 text-sm font-medium text-muted">{COPY.reflection}</p>
    </section>
  );
}

export function DeltaChip({ delta }: { delta: number }) {
  return (
    <span
      className={`rounded px-2 py-0.5 text-sm font-bold tabular-nums text-accent-ink ${delta > 0 ? "bg-good" : "bg-bad"}`}
    >
      {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
    </span>
  );
}

"use client";

import { COPY } from "@/lib/town/scenario";
import { getGroup, nextUnlock, type Allocation, type GroupDiff } from "@/lib/town/model";
import { DeltaChip } from "./LastMove";
import { GROUP_TONE } from "./tone";

/**
 * Every group whose credits moved from the even split, with uses gained and lost.
 * Rendered in the desktop sidebar and inside the phone sheet; `titleId` keeps ids unique.
 */
export default function ChangeList({
  diffs,
  allocation,
  lastMoveId,
  titleId,
  titleHidden = false,
}: {
  diffs: GroupDiff[];
  allocation: Allocation;
  lastMoveId: string | null;
  titleId: string;
  /** In the phone sheet the header button already shows it; keep the heading for the region name. */
  titleHidden?: boolean;
}) {
  return (
    <>
      <h2 id={titleId} className={titleHidden ? "sr-only" : "text-headline font-semibold"}>
        {COPY.changesTitle}
      </h2>
      {diffs.length === 0 ? (
        <p className="mt-2 text-callout text-muted">{COPY.changesEmpty}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5">
          {diffs.map((d) => {
            const group = getGroup(d.id);
            const next = nextUnlock(group, allocation[d.id]);
            return (
              <li
                key={d.id}
                className={`rounded-xl px-3 py-2 transition-colors ${lastMoveId === d.id ? "bg-paper" : ""}`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${GROUP_TONE[d.id].bg}`} />
                  <span aria-hidden>{group.icon}</span>
                  {group.name}
                  <DeltaChip delta={d.delta} />
                </div>
                <ul className="mt-1 flex flex-col gap-1 text-callout leading-snug">
                  {d.gained.map((u) => (
                    <li key={u.id} className="text-good">
                      <span aria-hidden className="font-bold">
                        ✓{" "}
                      </span>
                      <span className="font-semibold">
                        {u.label} {COPY.on}:
                      </span>{" "}
                      {u.onText}
                    </li>
                  ))}
                  {d.lost.map((u) => (
                    <li key={u.id} className="text-bad">
                      <span aria-hidden className="font-bold">
                        ✕{" "}
                      </span>
                      <span className="font-semibold">
                        {u.label} {COPY.off}:
                      </span>{" "}
                      {u.offText}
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
      <p className="mt-4 text-footnote text-muted">{COPY.reflection}</p>
    </>
  );
}

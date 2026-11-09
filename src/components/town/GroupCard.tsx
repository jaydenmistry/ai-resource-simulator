"use client";

import { COPY, STEP, type TownGroup } from "@/lib/town/scenario";
import {
  decreaseBlock,
  groupDemand,
  increaseBlock,
  isUseOn,
  nextUnlock,
  thresholds,
  type Allocation,
  type GroupDiff,
} from "@/lib/town/model";

interface Props {
  group: TownGroup;
  allocation: Allocation;
  /** The last move, if it touched this group. */
  lastMove: GroupDiff | null;
  budgetReasonIds: string;
  onAdjust: (delta: number) => void;
}

export default function GroupCard({ group, allocation, lastMove, budgetReasonIds, onAdjust }: Props) {
  const credits = allocation[group.id];
  const demand = groupDemand(group);
  const upBlock = increaseBlock(allocation, group.id);
  const downBlock = decreaseBlock(allocation, group.id);
  const next = nextUnlock(group, credits);
  const reasonId = `town-${group.id}-reason`;
  const localReason = upBlock === "full" ? COPY.blockedFull : downBlock === "empty" ? COPY.blockedEmpty : null;
  const justOn = new Set(lastMove?.gained.map((u) => u.id));
  const justOff = new Set(lastMove?.lost.map((u) => u.id));
  const touched = lastMove !== null;

  return (
    <section
      aria-labelledby={`town-${group.id}-name`}
      className={`flex flex-col rounded-xl border-2 bg-card p-4 transition-colors ${touched ? "border-ink" : "border-line"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`town-${group.id}-name`} className="flex items-center gap-2 text-xl font-bold leading-tight">
            <span aria-hidden className="text-2xl">
              {group.icon}
            </span>
            {group.name}
          </h2>
          <p className="mt-0.5 text-sm text-muted">{group.who}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <StepButton
            label={COPY.decrease(group.name)}
            disabled={downBlock !== null}
            describedBy={downBlock ? reasonId : undefined}
            onClick={() => onAdjust(-STEP)}
          >
            −{STEP}
          </StepButton>
          <output
            aria-label={`${group.name} credits`}
            className="w-12 text-center text-3xl font-bold tabular-nums"
          >
            {credits}
          </output>
          <StepButton
            label={COPY.increase(group.name)}
            disabled={upBlock !== null}
            describedBy={upBlock === "full" ? reasonId : upBlock === "budget" ? budgetReasonIds : undefined}
            onClick={() => onAdjust(STEP)}
          >
            +{STEP}
          </StepButton>
        </div>
      </div>

      <Meter group={group} credits={credits} demand={demand} />

      <p className="mt-1.5 text-sm text-muted">
        <span className="font-semibold text-ink">{COPY.creditsOf(credits, demand)}</span>
        {" · "}
        {next ? COPY.nextUnlock(next.needed, next.use.label) : COPY.allOn}
      </p>
      {localReason && (
        <p id={reasonId} className="mt-1 text-sm font-medium text-warn">
          {localReason}
        </p>
      )}

      <ul className="mt-3 flex flex-col gap-2">
        {group.uses.map((use) => {
          const on = isUseOn(group, use.id, credits);
          const flash = justOn.has(use.id) ? "on" : justOff.has(use.id) ? "off" : null;
          return (
            <li
              key={use.id}
              className={`rounded-lg border-2 px-3 py-2 ${
                flash === "on"
                  ? "border-good bg-good/10"
                  : flash === "off"
                    ? "border-bad bg-bad/10"
                    : "border-transparent"
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <StatusBadge on={on} />
                <span className={`font-semibold ${on ? "text-ink" : "text-muted line-through decoration-2"}`}>
                  {use.label}
                </span>
                {flash && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-accent-ink ${
                      flash === "on" ? "bg-good" : "bg-bad"
                    }`}
                  >
                    {flash === "on" ? COPY.justOn : COPY.justOff}
                  </span>
                )}
              </div>
              <p className={`mt-0.5 text-sm leading-snug sm:text-base ${on ? "text-ink" : "text-bad"}`}>
                {on ? use.onText : use.offText}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function StepButton({
  label,
  disabled,
  describedBy,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  describedBy?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onClick}
      className="h-12 min-w-12 rounded-lg border-2 border-ink bg-card px-2 text-lg font-bold tabular-nums text-ink hover:bg-ink hover:text-paper active:translate-y-px disabled:cursor-not-allowed disabled:border-line disabled:bg-paper disabled:text-muted disabled:hover:bg-paper disabled:hover:text-muted"
    >
      {children}
    </button>
  );
}

export function StatusBadge({ on }: { on: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-bold tracking-wide text-accent-ink ${
        on ? "bg-good" : "bg-bad"
      }`}
    >
      <span aria-hidden>{on ? "✓" : "✕"}</span>
      {on ? COPY.on : COPY.off}
    </span>
  );
}

/** Fill bar with a tick at each use's threshold, so you can see the next line to cross. */
function Meter({ group, credits, demand }: { group: TownGroup; credits: number; demand: number }) {
  return (
    <div
      aria-hidden
      className="relative mt-3 h-3 overflow-hidden rounded-full border border-line bg-paper"
    >
      <div className="h-full bg-ink transition-[width] duration-300" style={{ width: `${(credits / demand) * 100}%` }} />
      {thresholds(group)
        .slice(0, -1)
        .map(({ use, threshold }) => (
          <span
            key={use.id}
            className="absolute inset-y-0 w-0.5 bg-line"
            style={{ left: `${(threshold / demand) * 100}%` }}
          />
        ))}
    </div>
  );
}

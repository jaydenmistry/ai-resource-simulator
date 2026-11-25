"use client";

import { useEffect, useRef } from "react";
import { useAnimate, useReducedMotion } from "motion/react";
import { reducedFade, springs } from "@/lib/motion";
import { COPY, STEP, type TownGroup, type TownUse } from "@/lib/town/scenario";
import {
  decreaseBlock,
  groupDemand,
  increaseBlock,
  isUseOn,
  nextUnlock,
  type Allocation,
  type GroupDiff,
  type Wall,
} from "@/lib/town/model";
import CreditSlider from "./CreditSlider";
import { GROUP_TONE } from "./tone";

interface Props {
  group: TownGroup;
  allocation: Allocation;
  /** The current move, if it touched this group. */
  lastMove: GroupDiff | null;
  budgetReasonId: string;
  onStep: (delta: number) => void;
  onSet: (value: number, gestureStart: boolean) => void;
  onWall: (wall: Wall) => void;
}

export default function GroupCard({ group, allocation, lastMove, budgetReasonId, onStep, onSet, onWall }: Props) {
  const credits = allocation[group.id];
  const demand = groupDemand(group);
  const upBlock = increaseBlock(allocation, group.id);
  const downBlock = decreaseBlock(allocation, group.id);
  const next = nextUnlock(group, credits);
  const nameId = `town-${group.id}-name`;
  const reasonId = `town-${group.id}-reason`;
  const localReason = upBlock === "full" ? COPY.blockedFull : downBlock === "empty" ? COPY.blockedEmpty : null;
  const justOn = new Set(lastMove?.gained.map((u) => u.id));
  const justOff = new Set(lastMove?.lost.map((u) => u.id));
  const tone = GROUP_TONE[group.id];

  return (
    <section
      aria-labelledby={nameId}
      className={`flex flex-col rounded-card border bg-card p-4 shadow-sm transition-colors ${
        lastMove ? "border-ink" : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden
            className={`grid size-10 shrink-0 place-items-center rounded-xl text-xl ${tone.bg}`}
          >
            {group.icon}
          </span>
          <div className="min-w-0">
            <h2 id={nameId} className="text-headline font-semibold leading-tight">
              {group.name}
            </h2>
            <p className="text-footnote text-muted">{group.who}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <StepButton
            label={COPY.decrease(group.name)}
            disabled={downBlock !== null}
            describedBy={downBlock ? reasonId : undefined}
            onClick={() => onStep(-STEP)}
          >
            −{STEP}
          </StepButton>
          <output aria-label={`${group.name} credits`} className="w-11 text-center text-2xl font-bold tabular-nums">
            {credits}
          </output>
          <StepButton
            label={COPY.increase(group.name)}
            disabled={upBlock !== null}
            describedBy={upBlock === "full" ? reasonId : upBlock === "budget" ? budgetReasonId : undefined}
            onClick={() => onStep(STEP)}
          >
            +{STEP}
          </StepButton>
        </div>
      </div>

      <div className="mt-2">
        <CreditSlider group={group} allocation={allocation} labelledBy={nameId} onChange={onSet} onWall={onWall} />
      </div>

      <p className="text-footnote text-muted">
        <span className="font-semibold text-ink">{COPY.creditsOf(credits, demand)}</span>
        {" · "}
        {next ? COPY.nextUnlock(next.needed, next.use.label) : COPY.allOn}
      </p>
      {localReason && (
        <p id={reasonId} className="mt-1 text-footnote font-medium text-warn">
          {localReason}
        </p>
      )}

      <ul className="mt-3 flex flex-col gap-1.5">
        {group.uses.map((use) => (
          <UseRow
            key={use.id}
            use={use}
            on={isUseOn(group, use.id, credits)}
            flash={justOn.has(use.id) ? "on" : justOff.has(use.id) ? "off" : null}
          />
        ))}
      </ul>
    </section>
  );
}

/** One use: ON/OFF pill (symbol + text), its name, and what it means for people. */
function UseRow({ use, on, flash }: { use: TownUse; on: boolean; flash: "on" | "off" | null }) {
  const reduced = useReducedMotion() ?? false;
  const [pill, animate] = useAnimate<HTMLSpanElement>();
  const first = useRef(true);

  // Pop the pill the moment the use flips, the same commit the slider crosses the tick.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!pill.current) return;
    if (reduced) animate(pill.current, { opacity: [0.4, 1] }, reducedFade);
    else animate(pill.current, { scale: [0.9, 1] }, springs.default);
  }, [on, reduced, animate, pill]);

  return (
    <li
      className={`rounded-xl border-2 px-3 py-2 transition-colors duration-150 ${
        flash === "on" ? "border-good bg-good/10" : flash === "off" ? "border-bad bg-bad/10" : "border-transparent"
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          ref={pill}
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold tracking-wide text-accent-ink transition-colors duration-150 ${
            on ? "bg-good" : "bg-bad"
          }`}
        >
          <span aria-hidden>{on ? "✓" : "✕"}</span>
          {on ? COPY.on : COPY.off}
        </span>
        <span
          className={`font-semibold transition-colors duration-150 ${on ? "text-ink" : "text-muted line-through decoration-2"}`}
        >
          {use.label}
        </span>
        {flash && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-accent-ink ${
              flash === "on" ? "bg-good" : "bg-bad"
            }`}
          >
            {flash === "on" ? COPY.justOn : COPY.justOff}
          </span>
        )}
      </div>
      <p className={`mt-0.5 text-callout leading-snug transition-colors duration-150 ${on ? "text-ink" : "text-bad"}`}>
        {on ? use.onText : use.offText}
      </p>
    </li>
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
      className="pressable size-11 rounded-control border border-line bg-card text-base font-bold tabular-nums text-ink hover:border-ink disabled:cursor-not-allowed disabled:bg-paper disabled:text-muted disabled:hover:border-line"
    >
      {children}
    </button>
  );
}

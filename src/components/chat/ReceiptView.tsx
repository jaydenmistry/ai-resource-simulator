"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { comparisonFor } from "@/lib/receipt/comparisons";
import { reducedFade, springs } from "@/lib/motion";
import type { EvidenceKind, Receipt, ReceiptLine } from "@/lib/types";
import CountUp from "./CountUp";
import SourceLink from "./SourceLink";
import { RECEIPT_COPY } from "./copy";
import {
  CATEGORY_LABEL,
  comparisonAmount,
  formatCentral,
  formatRange,
  groupLines,
  KIND_CLASSES,
  KIND_INFO,
  receiptTotals,
  type TotalTile,
} from "./format";
import { DESKTOP_QUERY, useMediaQuery } from "./useMediaQuery";

/** Short per-line caveats shown on the receipt itself. */
const LINE_CAVEAT: Record<string, string> = {
  water_offsite: "Assumes Georgia's power grid. We can't confirm where Google ran this answer.",
};

export function KindBadge({ kind }: { kind: EvidenceKind }) {
  return (
    <span
      className={`inline-block shrink-0 rounded px-1.5 py-0.5 font-sans text-eyebrow font-bold uppercase ${KIND_CLASSES[kind].badge}`}
    >
      {KIND_INFO[kind].badge}
    </span>
  );
}

function SourceLinks({ ids }: { ids: string[] }) {
  return ids.map((id) => <SourceLink key={id} id={id} />);
}

/** One itemized line, inside "Show the math". Content unchanged from the original receipt. */
function Line({ line }: { line: ReceiptLine }) {
  const central = formatCentral(line);
  const range = formatRange(line);
  const comparison = comparisonFor(line);
  const caveat = LINE_CAVEAT[line.id];
  return (
    <li className={`border-l-4 py-2 pl-3 ${KIND_CLASSES[line.kind].edge}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className="min-w-0 flex-1 basis-44">{line.label}</span>
        {central ? (
          <span className="text-headline font-bold whitespace-nowrap tabular-nums">
            {line.kind === "modelled_estimate" && "≈ "}
            {central}
          </span>
        ) : (
          <span className="text-muted italic">no number</span>
        )}
      </div>
      {(range || comparison) && (
        <p className="text-right text-footnote text-muted">
          {range && <span className="whitespace-nowrap">range {range}</span>}
          {range && comparison && " · "}
          {comparison}
        </p>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-footnote">
        <KindBadge kind={line.kind} />
        <SourceLinks ids={line.sourceIds} />
      </div>
      {caveat && <p className="mt-1 text-footnote text-muted">{caveat}</p>}
      {line.note && (
        <details className="mt-1 text-footnote">
          <summary className="cursor-pointer text-muted select-none hover:text-ink">What does this mean?</summary>
          <p className="mt-1 font-sans text-callout">{line.note}</p>
        </details>
      )}
    </li>
  );
}

export function KindLegend() {
  return (
    <ul className="grid gap-1.5 text-footnote sm:grid-cols-2">
      {(Object.keys(KIND_INFO) as EvidenceKind[]).map((k) => (
        <li key={k} className="flex items-start gap-2">
          <KindBadge kind={k} />
          <span className="text-muted">{KIND_INFO[k].legend}</span>
        </li>
      ))}
    </ul>
  );
}

function Rule() {
  return <hr className="my-4 border-0 border-t-2 border-dashed border-line" />;
}

const TILE_COPY = {
  tokens: RECEIPT_COPY.tiles.tokens,
  electricity: RECEIPT_COPY.tiles.energy,
  water: RECEIPT_COPY.tiles.water,
  minerals: RECEIPT_COPY.tiles.minerals,
} as const;

function Tile({ tile, animate, className = "" }: { tile: TotalTile; animate: boolean; className?: string }) {
  const copy = TILE_COPY[tile.key];
  const line = tile.line;
  const cmp = line ? comparisonAmount(line) : null;
  const cmpText = cmp ? (cmp.type === "tv" ? RECEIPT_COPY.tvComparison(cmp.amount) : RECEIPT_COPY.dropsComparison(cmp.amount)) : null;
  // "Our estimate" / "No number" would repeat the badge, so only tokens and water show a detail line.
  const detail = tile.key === "tokens" || tile.key === "water" ? copy.detail : null;
  return (
    <div className={`flex min-w-0 flex-col gap-1 rounded-control border-t-4 bg-card p-3 font-sans ring-1 ring-line ${KIND_CLASSES[tile.kind].edge} ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-eyebrow text-muted uppercase">{copy.caption}</span>
        <KindBadge kind={tile.kind} />
      </div>
      {line && line.value !== null ? (
        <p className="flex flex-wrap items-baseline gap-x-1 text-figure tabular-nums max-sm:text-[1.75rem] sm:max-lg:text-[2rem]">
          <span className="whitespace-nowrap">
            {line.kind === "modelled_estimate" && <span className="mr-0.5 align-[0.15em] text-[0.6em] text-muted">≈</span>}
            <CountUp value={line.value} animateOnMount={animate} />
          </span>
          {line.unit !== "tokens" && <span className="text-headline text-muted">{line.unit}</span>}
        </p>
      ) : (
        <p className="text-callout">{RECEIPT_COPY.mineralsLine}</p>
      )}
      {detail && <p className="text-footnote text-muted">{detail}</p>}
      {cmpText && <p className="text-footnote text-muted">{cmpText}</p>}
    </div>
  );
}

function Watermark({ text }: { text: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden select-none">
      <span className="-rotate-[28deg] font-sans text-[clamp(4rem,18vw,9rem)] font-black tracking-[0.15em] text-warn opacity-[0.14]">
        {text}
      </span>
    </div>
  );
}

function MathDisclosure({ lines, defaultOpen }: { lines: ReceiptLine[]; defaultOpen?: boolean }) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? defaultOpen ?? isDesktop;
  const reduce = useReducedMotion();
  const id = useId();
  const groups = groupLines(lines);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setChoice(!open)}
        className="pressable flex min-h-11 w-full items-center justify-between gap-3 rounded-control px-2 py-2 text-left font-sans text-headline hover:bg-fill"
      >
        <span>{open ? RECEIPT_COPY.mathOpen : RECEIPT_COPY.mathClosed}</span>
        <motion.span
          aria-hidden
          className="inline-block text-muted"
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduce ? { duration: 0 } : springs.default}
        >
          ▾
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="math"
            id={id}
            // Clip only while the height animates, so source previews can overflow once open.
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0, overflow: "hidden" }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1, overflow: "hidden", transitionEnd: { overflow: "visible" } }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0, overflow: "hidden" }}
            transition={reduce ? reducedFade : springs.default}
          >
            {groups.map((g) => (
              <div key={g.category} className="pt-3">
                <h3 className="mb-1 text-eyebrow text-muted uppercase">{CATEGORY_LABEL[g.category]}</h3>
                <ul className="flex flex-col gap-1">
                  {g.lines.map((l) => (
                    <Line key={l.id} line={l} />
                  ))}
                </ul>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export interface ReceiptViewProps {
  receipt: Receipt;
  /** Play the print reveal and count-up on mount. */
  print?: boolean;
  /** Override the responsive default (open at ≥1024px, closed on phones). */
  defaultMathOpen?: boolean;
}

export default function ReceiptView({ receipt, print = true, defaultMathOpen }: ReceiptViewProps) {
  const reduce = useReducedMotion();
  const when = new Date(receipt.generatedAt);
  const cost = receipt.lines.filter((l) => l.kind !== "published_reference");
  const context = receipt.lines.filter((l) => l.kind === "published_reference");
  const tiles = receiptTotals(cost);
  const reveal = print
    ? reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: reducedFade }
      : {
          initial: { clipPath: "inset(0 0 100% 0)" },
          // Drop the clip once printed, so source previews aren't cut at the receipt's edge.
          animate: { clipPath: "inset(0 0 0% 0)", transitionEnd: { clipPath: "none" } },
          transition: springs.default,
        }
    : {};
  return (
    <motion.section
      aria-label={receipt.isExample ? "Example resource receipt" : "Resource receipt for this answer"}
      className="relative mx-auto w-full max-w-4xl bg-paper px-4 pt-6 pb-5 font-mono text-ink shadow-sm ring-1 ring-line sm:px-6"
      {...reveal}
    >
      {/* Perforated top edge: the receipt tears off under the answer. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-2 bg-[radial-gradient(circle_at_6px_0,var(--card)_4px,transparent_4.5px)] bg-[length:12px_8px] bg-repeat-x"
      />
      {receipt.isExample && <Watermark text={RECEIPT_COPY.exampleWatermark} />}
      <header className="relative text-center">
        <p className="text-2xl font-bold tracking-[0.3em]">RECEIPT</p>
        <p className="text-footnote text-muted">What it took to answer you</p>
        {receipt.isExample && (
          <p className="mt-2 rounded-control bg-warn px-2 py-1 text-eyebrow font-bold text-card uppercase">
            Example only · not a live answer
          </p>
        )}
        <dl className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-0.5 text-footnote text-muted">
          <div className="flex gap-1.5">
            <dt>Model</dt>
            <dd className="break-all text-ink">{receipt.model}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>Time</dt>
            <dd className="text-ink">
              <time dateTime={receipt.generatedAt} suppressHydrationWarning>
                {when.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
              </time>
            </dd>
          </div>
        </dl>
      </header>
      <Rule />
      {tiles.length > 0 && (
        <div className="relative grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {tiles.map((t) => (
            <Tile
              key={t.key}
              tile={t}
              animate={print}
              // Phones: tokens and minerals take full rows so the two estimates sit side by side.
              className={t.key === "tokens" || t.key === "minerals" ? "max-sm:col-span-2" : ""}
            />
          ))}
        </div>
      )}
      <Rule />
      <MathDisclosure lines={cost} defaultOpen={defaultMathOpen} />
      {context.length > 0 && (
        <>
          <Rule />
          <div className="relative rounded border-2 border-dashed border-kind-reference p-2">
            <h3 className="mb-1 text-eyebrow text-muted uppercase">For context, not this answer</h3>
            <ul className="flex flex-col gap-1">
              {context.map((l) => (
                <Line key={l.id} line={l} />
              ))}
            </ul>
          </div>
        </>
      )}
      <Rule />
      <KindLegend />
      <Rule />
      <p className="text-center text-footnote text-muted">
        Numbers computed by this app, not by the chatbot · methodology v{receipt.methodologyVersion} ·{" "}
        <Link href="/sources" className="underline underline-offset-2">
          how we know
        </Link>
      </p>
    </motion.section>
  );
}

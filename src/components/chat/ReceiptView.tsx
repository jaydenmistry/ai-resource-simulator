import Link from "next/link";
import { getSource } from "@/content/sources";
import { comparisonFor } from "@/lib/receipt/comparisons";
import type { EvidenceKind, Receipt, ReceiptLine } from "@/lib/types";
import { CATEGORY_LABEL, formatCentral, formatRange, groupLines, KIND_CLASSES, KIND_INFO, receiptSummary } from "./format";

/** Short per-line caveats shown on the receipt itself. */
const LINE_CAVEAT: Record<string, string> = {
  water_offsite: "Assumes Georgia's power grid. We can't confirm where Google ran this answer.",
};

function KindBadge({ kind }: { kind: EvidenceKind }) {
  return (
    <span
      className={`inline-block shrink-0 rounded px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase ${KIND_CLASSES[kind].badge}`}
    >
      {KIND_INFO[kind].badge}
    </span>
  );
}

function SourceLinks({ ids }: { ids: string[] }) {
  return ids.map((id) => (
    <Link key={id} href={`/sources#${id}`} className="text-accent underline underline-offset-2">
      {getSource(id)?.short ?? id}
    </Link>
  ));
}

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
          <span className="text-xl font-bold whitespace-nowrap">
            {line.kind === "modelled_estimate" && "≈ "}
            {central}
          </span>
        ) : (
          <span className="text-muted italic">no number</span>
        )}
      </div>
      {(range || comparison) && (
        <p className="text-right text-sm text-muted">
          {range && <span className="whitespace-nowrap">range {range}</span>}
          {range && comparison && " · "}
          {comparison}
        </p>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <KindBadge kind={line.kind} />
        <SourceLinks ids={line.sourceIds} />
      </div>
      {caveat && <p className="mt-1 text-sm text-muted">{caveat}</p>}
      {line.note && (
        <details className="mt-1 text-sm">
          <summary className="cursor-pointer text-muted select-none hover:text-ink">What does this mean?</summary>
          <p className="mt-1 font-sans text-base leading-snug">{line.note}</p>
        </details>
      )}
    </li>
  );
}

export function KindLegend() {
  return (
    <ul className="grid gap-1.5 text-sm">
      {(Object.keys(KIND_INFO) as EvidenceKind[]).map((k) => (
        <li key={k} className="flex items-start gap-2">
          <KindBadge kind={k} />
          <span className="text-muted">{KIND_INFO[k].legend}</span>
        </li>
      ))}
    </ul>
  );
}

/** One-glance totals for the projector: estimated electricity and total water, with comparisons. */
function Summary({ lines }: { lines: ReceiptLine[] }) {
  const figures = receiptSummary(lines);
  if (figures.length === 0) return null;
  return (
    <>
      <Rule />
      <p className="text-center text-sm font-bold tracking-widest text-muted uppercase">This answer, roughly</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {figures.map(({ label, line }) => (
          <div key={line.id} className="rounded border-2 border-kind-modelled px-3 py-2 text-center">
            <p className="text-sm text-muted">{label}</p>
            <p className="text-3xl font-bold whitespace-nowrap">≈ {formatCentral(line)}</p>
            <p className="text-sm text-muted">{comparisonFor(line)}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted">Estimates with wide ranges. The itemized lines below show each range and source.</p>
    </>
  );
}

function Rule() {
  return <hr className="my-3 border-0 border-t-2 border-dashed border-line" />;
}

export default function ReceiptView({ receipt }: { receipt: Receipt }) {
  const when = new Date(receipt.generatedAt);
  const cost = receipt.lines.filter((l) => l.kind !== "published_reference");
  const context = receipt.lines.filter((l) => l.kind === "published_reference");
  return (
    <section
      aria-label={receipt.isExample ? "Example resource receipt" : "Resource receipt for this answer"}
      className="mx-auto w-full max-w-xl bg-card px-4 py-5 font-mono text-ink shadow-md ring-1 ring-line sm:px-6"
    >
      <header className="text-center">
        <p className="text-2xl font-bold tracking-[0.3em]">RECEIPT</p>
        <p className="text-sm text-muted">What it took to answer you</p>
        {receipt.isExample && (
          <p className="mt-2 rounded bg-warn px-2 py-1 text-sm font-bold tracking-wider text-card uppercase">
            Example only · not a live answer
          </p>
        )}
      </header>
      <Rule />
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt className="text-muted">Model</dt>
        <dd className="text-right break-all">{receipt.model}</dd>
        <dt className="text-muted">Time</dt>
        <dd className="text-right">
          <time dateTime={receipt.generatedAt} suppressHydrationWarning>
            {when.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
          </time>
        </dd>
      </dl>
      <Summary lines={cost} />
      {groupLines(cost).map((g) => (
        <div key={g.category}>
          <Rule />
          <h3 className="mb-1 text-sm font-bold tracking-widest text-muted uppercase">{CATEGORY_LABEL[g.category]}</h3>
          <ul className="flex flex-col gap-1">
            {g.lines.map((l) => (
              <Line key={l.id} line={l} />
            ))}
          </ul>
        </div>
      ))}
      {context.length > 0 && (
        <>
          <Rule />
          <div className="rounded border-2 border-dashed border-kind-reference p-2">
            <h3 className="mb-1 text-sm font-bold tracking-widest text-muted uppercase">For context, not this answer</h3>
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
      <p className="text-center text-xs text-muted">
        Numbers computed by this app, not by the chatbot · methodology v{receipt.methodologyVersion} ·{" "}
        <Link href="/sources" className="underline underline-offset-2">
          how we know
        </Link>
      </p>
    </section>
  );
}

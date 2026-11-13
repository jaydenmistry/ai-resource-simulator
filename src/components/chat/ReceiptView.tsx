import Link from "next/link";
import { getSource } from "@/content/sources";
import type { EvidenceKind, Receipt, ReceiptLine } from "@/lib/types";
import { CATEGORY_LABEL, formatLineValue, groupLines, KIND_CLASSES, KIND_INFO } from "./format";

function KindBadge({ kind }: { kind: EvidenceKind }) {
  return (
    <span
      className={`inline-block rounded px-1.5 py-0.5 text-xs font-bold uppercase tracking-wider ${KIND_CLASSES[kind].badge}`}
    >
      {KIND_INFO[kind].badge}
    </span>
  );
}

function Line({ line }: { line: ReceiptLine }) {
  const value = formatLineValue(line);
  return (
    <li className={`border-l-4 py-2 pl-3 ${KIND_CLASSES[line.kind].edge}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 flex-1 basis-48">{line.label}</span>
        {value ? (
          <span className="text-lg font-bold whitespace-nowrap">{value}</span>
        ) : (
          <span className="text-muted italic">not quantifiable</span>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
        <KindBadge kind={line.kind} />
        {line.sourceIds.map((id) => (
          <Link key={id} href={`/sources#${id}`} className="text-accent underline underline-offset-2">
            {getSource(id)?.short ?? id}
          </Link>
        ))}
      </div>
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
    <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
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
  return <hr className="my-3 border-0 border-t-2 border-dashed border-line" />;
}

export default function ReceiptView({ receipt }: { receipt: Receipt }) {
  const when = new Date(receipt.generatedAt);
  return (
    <section
      aria-label={receipt.isExample ? "Example resource receipt" : "Resource receipt for this answer"}
      className="mx-auto w-full max-w-xl bg-card px-4 py-5 font-mono text-ink shadow-md ring-1 ring-line sm:px-6"
    >
      <header className="text-center">
        <p className="text-xl font-bold tracking-[0.3em]">RECEIPT</p>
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
      {groupLines(receipt.lines).map((g) => (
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
      <Rule />
      <KindLegend />
      <Rule />
      <p className="text-center text-xs text-muted">
        Computed by this app, not by the chatbot · methodology v{receipt.methodologyVersion} ·{" "}
        <Link href="/sources" className="underline underline-offset-2">
          how we know
        </Link>
      </p>
    </section>
  );
}

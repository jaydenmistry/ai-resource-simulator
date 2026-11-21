import type { Metadata } from "next";
import Link from "next/link";
import { KIND_CLASSES, KIND_INFO } from "@/components/chat/format";
import PageTransition from "@/components/shell/PageTransition";
import { EXPLAINER } from "@/content/explainer";
import { METHODOLOGY_VERSION, REFERENCES, type ReferenceValue } from "@/content/methodology";
import { SOURCES, getSource } from "@/content/sources";
import { UI_COPY } from "@/content/ui";
import type { SourceType } from "@/lib/types";
import SourcesToc from "./SourcesToc";

export const metadata: Metadata = { title: "How we know · The Receipt" };

const TYPE_LABEL: Record<SourceType, string> = {
  primary_disclosure: "Primary data",
  peer_reviewed: "Peer-reviewed",
  preprint: "Preprint",
  report: "Report",
  news: "News",
  course: "Course reading",
};

/** Sections land below the sticky header and table of contents. */
const ANCHOR = "scroll-mt-[calc(var(--header-h)+4rem)]";

function fmt(n: number) {
  return n.toLocaleString("en-US", { maximumSignificantDigits: 4 });
}

function SourceRefs({ ids }: { ids?: string[] }) {
  if (!ids?.length) return null;
  return (
    <span className="text-footnote text-muted">
      {" "}
      [
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && "; "}
          <a href={`#${id}`} className="underline decoration-line underline-offset-2 hover:text-accent">
            {getSource(id)?.short ?? id}
          </a>
        </span>
      ))}
      ]
    </span>
  );
}

function FactorCard({ r }: { r: ReferenceValue }) {
  return (
    <article
      id={`factor-${r.id}`}
      className={`flex flex-col rounded-card border-l-4 bg-card p-5 shadow-[0_1px_2px_rgb(28_26_23/0.06)] ring-1 ring-line ${KIND_CLASSES[r.kind].edge}`}
    >
      <span
        className={`self-start rounded px-1.5 py-0.5 text-eyebrow uppercase ${KIND_CLASSES[r.kind].badge}`}
      >
        {KIND_INFO[r.kind].badge}
      </span>
      <h3 className="mt-3 text-headline">{r.label}</h3>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2 font-mono">
        <span className="text-title tabular-nums">
          {fmt(r.value)} <span className="text-callout">{r.unit}</span>
        </span>
        {r.low !== undefined && r.high !== undefined && (
          <span className="text-footnote text-muted">
            range {fmt(r.low)}–{fmt(r.high)}
          </span>
        )}
      </p>
      <dl className="mt-4 grid gap-3 text-callout">
        <div>
          <dt className="text-eyebrow text-muted uppercase">Applies to</dt>
          <dd className="mt-0.5">{r.appliesTo}</dd>
        </div>
        {r.derivation && (
          <div>
            <dt className="text-eyebrow text-muted uppercase">How we got it</dt>
            <dd className="mt-0.5">{r.derivation}</dd>
          </div>
        )}
        <div>
          <dt className="text-eyebrow text-muted uppercase">Caveat</dt>
          <dd className="mt-0.5 text-muted">{r.caveat}</dd>
        </div>
      </dl>
      <div className="mt-3">
        <SourceRefs ids={r.sourceIds} />
      </div>
    </article>
  );
}

/** Owner: agent 1. Renders agent 4's content. Source anchors: /sources#<source.id>. */
export default function SourcesPage() {
  const factors = Object.values(REFERENCES) as ReferenceValue[];
  const toc = [
    ...EXPLAINER.map((s) => ({ id: s.id, title: s.heading })),
    { id: "numbers", title: "The numbers" },
    { id: "sources", title: "Sources" },
  ];
  return (
    <PageTransition>
      <div className="flex flex-col gap-10">
        <header className="max-w-3xl">
          <p className="text-eyebrow text-accent uppercase">How we know</p>
          <h1 className="mt-2 text-display text-balance">Where the receipt&rsquo;s numbers come from</h1>
        </header>

        <SourcesToc label={UI_COPY.sources.tocLabel} items={toc} />

        <div className="flex flex-col gap-14">
          {EXPLAINER.map((s) => (
            <section key={s.id} id={s.id} className={`max-w-[68ch] ${ANCHOR}`}>
              <h2 className="text-title text-balance">{s.heading}</h2>
              {s.paragraphs.map((p, i) => (
                <p key={i} className="mt-4 text-body">
                  {p}
                  {i === s.paragraphs.length - 1 && <SourceRefs ids={s.sourceIds} />}
                </p>
              ))}
            </section>
          ))}

          <section id="numbers" className={ANCHOR}>
            <div className="max-w-[68ch]">
              <h2 className="text-title">The numbers behind every receipt</h2>
              <p className="mt-4 text-body">
                The chatbot never writes its own receipt. Our code takes the number of tokens Google&rsquo;s API says the
                answer generated and multiplies it by the factors below. Each range shows how uncertain that step is.
                Methodology version {METHODOLOGY_VERSION}.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 [overflow-wrap:anywhere] md:grid-cols-2">
              {factors.map((r) => (
                <FactorCard key={r.id} r={r} />
              ))}
            </div>
          </section>

          <section id="sources" className={ANCHOR}>
            <h2 className="text-title">Sources</h2>
            <ol className="mt-6 grid grid-cols-1 gap-3 [overflow-wrap:anywhere]">
              {SOURCES.map((s) => (
                <li
                  key={s.id}
                  id={s.id}
                  className={`${ANCHOR} rounded-card bg-card p-5 ring-1 ring-line target:animate-[target-flash_1.6s_ease-out] motion-reduce:target:animate-none motion-reduce:target:ring-2 motion-reduce:target:ring-accent`}
                >
                  <span className="inline-block rounded-full bg-fill px-2.5 py-0.5 text-footnote">
                    {TYPE_LABEL[s.type]}
                  </span>
                  <a
                    href={s.url}
                    className="mt-2 block text-headline underline decoration-line underline-offset-4 hover:text-accent hover:decoration-accent"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {s.title}
                  </a>
                  <p className="mt-1 text-footnote text-muted">
                    {s.authors} · {s.publisher} · {s.year}
                  </p>
                  <p className="mt-3 text-callout">
                    <span className="font-semibold">Used for:</span> {s.supports}
                  </p>
                  {s.notes && <p className="mt-1 text-callout text-muted">{s.notes}</p>}
                </li>
              ))}
            </ol>
          </section>

          <p>
            <Link href="/" transitionTypes={["nav-back"]} className="pressable inline-block text-callout underline underline-offset-4 hover:text-accent">
              ← Back to asking questions
            </Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
}

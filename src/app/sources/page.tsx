import type { Metadata } from "next";
import Link from "next/link";
import { EXPLAINER } from "@/content/explainer";
import { METHODOLOGY_VERSION, REFERENCES, type ReferenceValue } from "@/content/methodology";
import { SOURCES, getSource } from "@/content/sources";
import type { SourceType } from "@/lib/types";

export const metadata: Metadata = { title: "How we know — The Receipt" };

const TYPE_LABEL: Record<SourceType, string> = {
  primary_disclosure: "Primary data",
  peer_reviewed: "Peer-reviewed",
  preprint: "Preprint",
  report: "Report",
  news: "News",
  course: "Course reading",
};

const KIND_STYLE: Record<ReferenceValue["kind"], { label: string; cls: string }> = {
  published_reference: { label: "Published reference", cls: "border-kind-reference text-kind-reference" },
  modelled_estimate: { label: "Our modelled factor", cls: "border-kind-modelled text-kind-modelled" },
};

function fmt(n: number) {
  return n.toLocaleString("en-US", { maximumSignificantDigits: 4 });
}

function SourceRefs({ ids }: { ids?: string[] }) {
  if (!ids?.length) return null;
  return (
    <span className="text-sm text-muted">
      {" "}
      [
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && "; "}
          <a href={`#${id}`} className="underline hover:text-accent">
            {getSource(id)?.short ?? id}
          </a>
        </span>
      ))}
      ]
    </span>
  );
}

/** Owner: agent 1. Renders agent 4's content. Source anchors: /sources#<source.id>. */
export default function SourcesPage() {
  const factors = Object.values(REFERENCES) as ReferenceValue[];
  return (
    <div className="flex flex-col gap-12">
      <header>
        <p className="text-sm font-medium uppercase tracking-wide text-accent">How we know</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Where the receipt&rsquo;s numbers come from</h1>
        <nav aria-label="On this page" className="mt-4 flex flex-wrap gap-2 text-sm">
          {EXPLAINER.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-full border border-line bg-card px-3 py-1 hover:border-accent">
              {s.heading}
            </a>
          ))}
          <a href="#numbers" className="rounded-full border border-line bg-card px-3 py-1 hover:border-accent">The numbers</a>
          <a href="#sources" className="rounded-full border border-line bg-card px-3 py-1 hover:border-accent">Sources</a>
        </nav>
      </header>

      {EXPLAINER.map((s) => (
        <section key={s.id} id={s.id} className="scroll-mt-6">
          <h2 className="text-2xl font-semibold">{s.heading}</h2>
          {s.paragraphs.map((p, i) => (
            <p key={i} className="mt-3 max-w-3xl text-lg leading-relaxed">
              {p}
              {i === s.paragraphs.length - 1 && <SourceRefs ids={s.sourceIds} />}
            </p>
          ))}
        </section>
      ))}

      <section id="numbers" className="scroll-mt-6">
        <h2 className="text-2xl font-semibold">The numbers behind every receipt</h2>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed">
          The chatbot never writes its own receipt. Our code takes the token counts Google&rsquo;s API reports for your
          answer and multiplies them by the factors below. Ranges show how uncertain each step is. Methodology version{" "}
          {METHODOLOGY_VERSION}.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {factors.map((r) => (
            <article key={r.id} id={`factor-${r.id}`} className="rounded-lg border border-line bg-card p-4">
              <span className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${KIND_STYLE[r.kind].cls}`}>
                {KIND_STYLE[r.kind].label}
              </span>
              <h3 className="mt-2 font-semibold">{r.label}</h3>
              <p className="mt-1 font-mono text-xl">
                {fmt(r.value)} {r.unit}
                {r.low !== undefined && r.high !== undefined && (
                  <span className="ml-2 text-base text-muted">
                    (range {fmt(r.low)}–{fmt(r.high)})
                  </span>
                )}
              </p>
              <p className="mt-2 text-sm"><span className="font-medium">Applies to:</span> {r.appliesTo}</p>
              {r.derivation && <p className="mt-2 text-sm"><span className="font-medium">How we got it:</span> {r.derivation}</p>}
              <p className="mt-2 text-sm text-muted"><span className="font-medium">Caveat:</span> {r.caveat}</p>
              <SourceRefs ids={r.sourceIds} />
            </article>
          ))}
        </div>
      </section>

      <section id="sources" className="scroll-mt-6">
        <h2 className="text-2xl font-semibold">Sources</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {SOURCES.map((s) => (
            <li
              key={s.id}
              id={s.id}
              className="scroll-mt-6 rounded-lg border border-line bg-card p-4 target:border-accent target:ring-2 target:ring-accent"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded bg-paper px-2 py-0.5 font-medium">{TYPE_LABEL[s.type]}</span>
                {!s.verified && <span className="rounded bg-paper px-2 py-0.5 text-warn">Details not yet confirmed</span>}
              </div>
              <a href={s.url} className="mt-1 block font-medium underline hover:text-accent" target="_blank" rel="noreferrer">
                {s.title}
              </a>
              <div className="text-sm text-muted">
                {s.authors} · {s.publisher} · {s.year}
              </div>
              <p className="mt-2 text-sm"><span className="font-medium">Used for:</span> {s.supports}</p>
              {s.notes && <p className="mt-1 text-sm text-muted">{s.notes}</p>}
            </li>
          ))}
        </ol>
      </section>

      <p>
        <Link href="/" className="underline hover:text-accent">← Back to asking questions</Link>
      </p>
    </div>
  );
}

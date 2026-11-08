import type { Metadata } from "next";
import { EXPLAINER } from "@/content/explainer";
import { SOURCES } from "@/content/sources";

export const metadata: Metadata = { title: "How we know — The Receipt" };

/** Owner: agent 1. Renders agent 4's content. Source anchors: /sources#<source.id>. */
export default function SourcesPage() {
  return (
    <div className="flex flex-col gap-10">
      {EXPLAINER.map((s) => (
        <section key={s.id} id={s.id}>
          <h2 className="text-2xl font-semibold">{s.heading}</h2>
          {s.paragraphs.map((p, i) => (
            <p key={i} className="mt-3 max-w-3xl leading-relaxed">{p}</p>
          ))}
        </section>
      ))}
      <section id="sources">
        <h2 className="text-2xl font-semibold">Sources</h2>
        <ol className="mt-4 flex flex-col gap-4">
          {SOURCES.map((s) => (
            <li key={s.id} id={s.id} className="scroll-mt-24 rounded-lg border border-line bg-card p-4 target:ring-2 target:ring-accent">
              <a href={s.url} className="font-medium underline" target="_blank" rel="noreferrer">{s.title}</a>
              <div className="text-sm text-muted">{s.authors} · {s.publisher} · {s.year}</div>
              <p className="mt-2 text-sm">{s.supports}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

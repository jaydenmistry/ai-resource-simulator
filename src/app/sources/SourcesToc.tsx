"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { springs } from "@/lib/motion";

/**
 * Sticky, horizontally scrollable table of contents for /sources. Owner: agent 1.
 * Highlights the section currently in view; the highlight pill slides between chips.
 */
export default function SourcesToc({ label, items }: { label: string; items: { id: string; title: string }[] }) {
  const [current, setCurrent] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const sections = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => el !== null);
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.set(e.target.id, e.boundingClientRect.top);
          else visible.delete(e.target.id);
        }
        // The topmost section still on screen is the one being read.
        const top = [...visible.entries()].sort((a, b) => a[1] - b[1])[0];
        if (top) setCurrent(top[0]);
      },
      { rootMargin: "-30% 0px -55% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [items]);

  // Keep the current chip in view inside the horizontal scroller.
  useEffect(() => {
    if (!current) return;
    // Scroll only the chip row; scrollIntoView would also scroll the page sideways on phones.
    const list = listRef.current;
    const chip = list?.querySelector<HTMLElement>(`[data-toc="${current}"]`);
    if (!list || !chip) return;
    const left = chip.offsetLeft - list.offsetLeft;
    const right = left + chip.offsetWidth;
    if (left < list.scrollLeft || right > list.scrollLeft + list.clientWidth) {
      list.scrollTo({ left: Math.max(0, left - 24), behavior: "smooth" });
    }
  }, [current]);

  return (
    <nav
      aria-label={label}
      className="material-chrome sticky z-30 -mx-4 px-4 py-2 sm:mx-0 sm:rounded-card"
      style={{ top: "var(--header-h)" }}
    >
      <ul ref={listRef} className="flex gap-1 overflow-x-auto [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-16px),transparent)] px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => {
          const active = item.id === current;
          return (
            <li key={item.id} className="shrink-0">
              <a
                href={`#${item.id}`}
                data-toc={item.id}
                aria-current={active ? "location" : undefined}
                className={`pressable relative block rounded-full px-3 py-1.5 text-footnote whitespace-nowrap transition-colors ${
                  active ? "text-paper" : "text-muted hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="toc-pill"
                    transition={springs.default}
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-ink"
                  />
                )}
                <span className="relative">{item.title}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

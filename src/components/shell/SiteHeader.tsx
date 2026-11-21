"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { springs } from "@/lib/motion";

/** Nav order doubles as spatial order: moving right in this list slides content in from the right. */
export const NAV = [
  { href: "/", label: "Ask" },
  { href: "/town", label: "The town" },
  { href: "/sources", label: "How we know" },
] as const;

export function navIndex(pathname: string): number {
  return NAV.findIndex((item) => (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)));
}

/** Transition type for a link from the current page to `href`, so slides match nav order. */
export function directionTo(pathname: string, href: string): string[] {
  const from = navIndex(pathname);
  const to = navIndex(href);
  if (from < 0 || to < 0 || from === to) return [];
  return [to > from ? "nav-forward" : "nav-back"];
}

/**
 * Translucent sticky header (material-chrome) with a segmented control. Owner: agent 1.
 * The selected pill slides between segments on a spring and starts from wherever it is.
 */
export default function SiteHeader() {
  const pathname = usePathname();
  const active = navIndex(pathname);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  // Publish the header's height as --header-h so other sticky chrome can sit right under it.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      ref={headerRef}
      className="material-chrome scroll-edge sticky top-0 z-40"
      data-scrolled={scrolled}
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <Link
          href="/"
          transitionTypes={directionTo(pathname, "/")}
          className="pressable self-start rounded-md text-headline font-semibold sm:self-auto"
        >
          The Receipt <span className="font-normal text-muted">· what AI costs</span>
        </Link>
        <nav aria-label="Main" className="flex rounded-control bg-fill p-0.5">
          {NAV.map((item, i) => {
            const selected = i === active;
            return (
              <Link
                key={item.href}
                href={item.href}
                transitionTypes={directionTo(pathname, item.href)}
                aria-current={selected ? "page" : undefined}
                className={`pressable relative min-h-11 flex-auto rounded-[calc(var(--radius-control)-2px)] px-2 sm:px-4 text-center text-callout leading-11 font-medium whitespace-nowrap transition-colors ${
                  selected ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="nav-pill"
                    transition={springs.default}
                    aria-hidden
                    className="absolute inset-0 rounded-[calc(var(--radius-control)-2px)] bg-card shadow-[0_1px_3px_rgb(28_26_23/0.12),0_0_0_0.5px_rgb(28_26_23/0.06)]"
                  />
                )}
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

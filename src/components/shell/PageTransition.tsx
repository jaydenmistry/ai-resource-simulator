import { ViewTransition } from "react";

const DIRECTIONAL = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" } as const;

/**
 * Wrap each page's content so navigations tagged nav-forward / nav-back slide in the
 * direction of the nav order (docs/REDESIGN.md §3). Untagged navigations (browser back,
 * refresh) don't slide. Must live in page.tsx, not the layout, so enter/exit fire.
 */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={DIRECTIONAL} exit={DIRECTIONAL} default="none">
      {children}
    </ViewTransition>
  );
}

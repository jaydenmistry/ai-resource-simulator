"use client";

import { MotionConfig } from "motion/react";
import { springs } from "@/lib/motion";

/**
 * App-wide motion defaults. Owner: agent 1.
 * reducedMotion="user" makes every Motion animation honor prefers-reduced-motion
 * (transforms are skipped, opacity still animates), and springs.default is the house spring.
 */
export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={springs.default}>
      {children}
    </MotionConfig>
  );
}

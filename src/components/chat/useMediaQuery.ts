"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Live media-query match. The server snapshot is `serverValue`, so hydration never
 * mismatches; on the client the real value applies right after mount (or immediately
 * for components that first mount on the client).
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

export const DESKTOP_QUERY = "(min-width: 1024px)";

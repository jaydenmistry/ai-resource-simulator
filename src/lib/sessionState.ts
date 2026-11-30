/**
 * Per-tab persistence for state that should survive navigating away and back (pages
 * render per request, so client state would otherwise reset). sessionStorage only:
 * nothing leaves the browser, it clears when the tab closes, and every read is validated.
 */
export function readSession<T>(key: string, isValid: (v: unknown) => v is T): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw || raw.length > 200_000) return null;
    const v: unknown = JSON.parse(raw);
    return isValid(v) ? v : null;
  } catch {
    return null;
  }
}

export function writeSession(key: string, value: unknown) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: state just won't persist.
  }
}

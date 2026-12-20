import { useEffect, useState } from "react";

const DESKTOP_POINTER_QUERY = "(min-width: 768px) and (pointer: fine)";
const MOBILE_QUERY = "(max-width: 767px)";

function getMatch(query: string, fallback = false): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return fallback;
  }
  return window.matchMedia(query).matches;
}

/**
 * True only on viewports >= 768px with a fine (mouse/trackpad) pointer.
 * Used to disable tilt, magnetic pull, cursor glow, and mouse parallax on touch/mobile.
 */
export function useIsDesktopPointer(): boolean {
  const [matches, setMatches] = useState<boolean>(() => getMatch(DESKTOP_POINTER_QUERY, false));

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(DESKTOP_POINTER_QUERY);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return matches;
}

/**
 * True on viewports under 768px.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => getMatch(MOBILE_QUERY, false));

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isMobile;
}

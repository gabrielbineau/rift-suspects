"use client";

import { useEffect, useState } from "react";

/**
 * Keeps the screen on while `active` (Screen Wake Lock API), so the phone
 * does not sleep and miss a Double-face or Droid alert. The browser drops
 * the lock when the tab is hidden: it is asked again when the tab comes back.
 * Returns whether the lock is currently held.
 */
export function useWakeLock(active: boolean): boolean {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = async () => {
      if (document.visibilityState !== "visible" || sentinel) return;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          void lock.release();
          return;
        }
        sentinel = lock;
        setHeld(true);
        lock.addEventListener("release", () => {
          sentinel = null;
          setHeld(false);
        });
      } catch {
        // Refused (battery saver, no permission…): the screen may sleep.
        setHeld(false);
      }
    };

    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      void sentinel?.release();
    };
  }, [active]);

  return active && held;
}

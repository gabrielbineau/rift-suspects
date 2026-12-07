"use client";

import { useEffect, useState, type ReactNode } from "react";

interface HoldToRevealProps {
  /** Shown while hidden, e.g. "Maintiens appuyé pour voir ton rôle". */
  label: string;
  hint?: string;
  releaseHint: string;
  /** Rendered only while held: hidden content is not in the DOM. */
  children: ReactNode;
  onReveal?: () => void;
  highlight?: boolean;
  className?: string;
}

/**
 * Secret content shown only while pressed (pointer, touch, or Space/Enter),
 * so nobody can read it over the player's shoulder.
 */
export function HoldToReveal({
  label,
  hint,
  releaseHint,
  children,
  onReveal,
  highlight = false,
  className = "",
}: HoldToRevealProps) {
  const [held, setHeld] = useState(false);

  function show() {
    if (held) return;
    setHeld(true);
    onReveal?.();
  }
  const hide = () => setHeld(false);

  // Hide when the tab goes to the background.
  useEffect(() => {
    if (!held) return;
    const onHidden = () => setHeld(false);
    window.addEventListener("blur", onHidden);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("blur", onHidden);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [held]);

  return (
    <button
      type="button"
      data-testid="hold-to-reveal"
      aria-pressed={held}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        show();
      }}
      onPointerUp={hide}
      onPointerCancel={hide}
      onLostPointerCapture={hide}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          show();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") hide();
      }}
      onBlur={hide}
      onContextMenu={(e) => e.preventDefault()}
      className={`flex min-h-48 w-full touch-none flex-col items-center justify-center gap-2 rounded-2xl border p-6 text-center transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
        held
          ? "border-violet-400/60 bg-zinc-900"
          : highlight
            ? "animate-pulse border-amber-400/70 bg-amber-500/10"
            : "border-dashed border-white/20 bg-zinc-900/70 hover:bg-zinc-900"
      } ${className}`}
    >
      {held ? (
        <>
          {children}
          <span className="mt-2 text-xs text-zinc-500">{releaseHint}</span>
        </>
      ) : (
        <>
          <span className="text-4xl" aria-hidden>
            🂠
          </span>
          <span className="font-medium text-zinc-100">{label}</span>
          {hint && <span className="text-sm text-zinc-400">{hint}</span>}
        </>
      )}
    </button>
  );
}

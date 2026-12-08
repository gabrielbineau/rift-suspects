"use client";

import { motion } from "motion/react";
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
      className={`flex min-h-48 w-full touch-none flex-col items-center justify-center gap-2 rounded-2xl border p-6 text-center transition-colors select-none [perspective:800px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rift-400 ${
        held
          ? "border-rift-400/60 bg-ink-900"
          : highlight
            ? "animate-pulse border-amber-400/70 bg-amber-500/10"
            : "border-dashed border-white/20 bg-ink-900/70 hover:bg-ink-900"
      } ${className}`}
    >
      {held ? (
        // Flips in when pressed. No exit animation: the secret leaves the
        // DOM as soon as the card is released.
        <motion.div
          initial={{ opacity: 0, rotateY: -80, scale: 0.94 }}
          animate={{ opacity: 1, rotateY: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 26 }}
          className="flex w-full flex-col items-center gap-2 [transform-style:preserve-3d]"
        >
          {children}
          <span className="mt-2 text-xs text-ink-400">{releaseHint}</span>
        </motion.div>
      ) : (
        <>
          <span className="text-4xl" aria-hidden>
            🂠
          </span>
          <span className="font-medium text-ink-100">{label}</span>
          {hint && <span className="text-sm text-ink-400">{hint}</span>}
        </>
      )}
    </button>
  );
}

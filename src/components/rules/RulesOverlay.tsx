"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fr } from "@/lib/i18n/fr";

const OpenRulesContext = createContext<() => void>(() => {});

/**
 * Rules overlay: a modal dialog over the current screen, so opening the rules
 * never navigates away (no lost input, same phase when closed). `document` is
 * the server-rendered RulesDocument, only mounted while open so its heading
 * ids do not clash with the « Règles » page.
 */
export function RulesProvider({
  document,
  children,
}: {
  document: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openRules = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    if (!open && dialog.open) dialog.close();
    // Keep the page behind from scrolling while the rules are open.
    const root = window.document.documentElement;
    root.style.overflow = open ? "hidden" : "";
    return () => {
      root.style.overflow = "";
    };
  }, [open]);

  return (
    <OpenRulesContext.Provider value={openRules}>
      {children}
      <dialog
        ref={dialogRef}
        aria-label={fr.rules.title}
        // Escape closes the dialog natively: keep the state in step.
        onClose={() => setOpen(false)}
        className="m-auto h-[calc(100dvh-2rem)] max-h-none w-[calc(100vw-2rem)] max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-ink-900 p-0 text-ink-100 shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="sticky top-0 z-10 flex justify-end border-b border-white/10 bg-ink-900/95 px-4 py-2 backdrop-blur">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-xl bg-white/10 px-3 py-1.5 text-sm font-semibold text-ink-100 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rift-400"
          >
            {fr.rules.close}
          </button>
        </div>
        <div className="flex flex-col gap-4 px-4 pt-2 pb-8">
          {open && document}
        </div>
      </dialog>
    </OpenRulesContext.Provider>
  );
}

/** Opens the rules overlay. `variant` matches where the button sits. */
export function RulesButton({
  variant = "header",
}: {
  variant?: "header" | "footer";
}) {
  const openRules = useContext(OpenRulesContext);
  const style =
    variant === "footer"
      ? "text-sm text-rift-300 underline"
      : "rounded-xl px-2.5 py-1 text-sm text-ink-300 hover:bg-white/10 hover:text-white";
  return (
    <button
      type="button"
      onClick={openRules}
      aria-haspopup="dialog"
      className={`${style} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rift-400`}
    >
      {variant === "footer" ? fr.rules.link : fr.rules.short}
    </button>
  );
}

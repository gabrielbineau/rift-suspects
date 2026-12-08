import type { HTMLAttributes } from "react";

export function Card({
  className = "",
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-white/10 bg-ink-900/70 p-5 shadow-xl ring-1 shadow-black/30 ring-rift-400/5 backdrop-blur-sm ring-inset ${className}`}
      {...props}
    />
  );
}

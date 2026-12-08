import type { HTMLAttributes } from "react";

export function Card({
  className = "",
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`bg-ink-900/70 ring-rift-400/5 rounded-2xl border border-white/10 p-5 shadow-xl ring-1 shadow-black/30 backdrop-blur-sm ring-inset ${className}`}
      {...props}
    />
  );
}

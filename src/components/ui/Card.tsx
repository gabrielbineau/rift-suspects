import type { HTMLAttributes } from "react";

export function Card({
  className = "",
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-white/10 bg-zinc-900/70 p-5 shadow-lg shadow-black/20 ${className}`}
      {...props}
    />
  );
}

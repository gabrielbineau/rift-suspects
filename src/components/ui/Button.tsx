import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  // White on rift-600/700 keeps a contrast above 6:1.
  primary:
    "bg-gradient-to-r from-rift-700 to-rift-600 text-white shadow-lg shadow-rift-900/40 hover:from-rift-600 hover:to-rift-600 disabled:from-rift-700/40 disabled:to-rift-600/40 disabled:text-white/60 disabled:shadow-none",
  secondary: "bg-white/10 text-ink-100 hover:bg-white/15 disabled:text-ink-500",
  ghost: "text-ink-300 hover:bg-white/10 hover:text-white",
  danger: "text-rose-300 hover:bg-rose-500/15 hover:text-rose-200",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "md" | "sm";
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const sizing = size === "sm" ? "px-2.5 py-1 text-sm" : "px-4 py-2.5";
  return (
    <button
      type={type}
      className={`rounded-xl font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rift-400 disabled:cursor-not-allowed ${sizing} ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

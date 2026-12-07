import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-violet-500 text-white hover:bg-violet-400 disabled:bg-violet-500/40",
  secondary:
    "bg-white/10 text-zinc-100 hover:bg-white/15 disabled:text-zinc-500",
  ghost: "text-zinc-300 hover:bg-white/10 hover:text-white",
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
      className={`rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 disabled:cursor-not-allowed ${sizing} ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

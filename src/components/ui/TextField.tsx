import type { InputHTMLAttributes } from "react";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export function TextField({
  label,
  id,
  className = "",
  ...props
}: TextFieldProps) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5 text-sm text-zinc-300">
      {label}
      <input
        id={id}
        className={`rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-base text-zinc-50 placeholder:text-zinc-600 focus:border-violet-400 focus:outline-none ${className}`}
        {...props}
      />
    </label>
  );
}

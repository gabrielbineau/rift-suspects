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
    <label htmlFor={id} className="flex flex-col gap-1.5 text-sm text-ink-300">
      {label}
      <input
        id={id}
        className={`rounded-lg border border-white/10 bg-ink-950 px-3 py-2.5 text-base text-ink-50 placeholder:text-ink-400 focus:border-rift-400 focus:outline-none ${className}`}
        {...props}
      />
    </label>
  );
}

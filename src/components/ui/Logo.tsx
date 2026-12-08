import { useId } from "react";

/**
 * Original Rift Suspects mark: a magnifying glass whose lens is split by a
 * jagged rift. Pure SVG, no external asset.
 */
export function LogoMark({ className = "size-10" }: { className?: string }) {
  const id = useId();
  const gradient = `${id}-g`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dcc6ff" />
          <stop offset="0.5" stopColor="#ad78ff" />
          <stop offset="1" stopColor="#ff5fa8" />
        </linearGradient>
      </defs>
      <circle
        cx="27"
        cy="27"
        r="17"
        fill="#18172a"
        stroke={`url(#${gradient})`}
        strokeWidth="5"
      />
      <path
        d="M21 13 L29 24 L23 29 L33 41"
        fill="none"
        stroke={`url(#${gradient})`}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M40 40 L55 55"
        stroke={`url(#${gradient})`}
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}

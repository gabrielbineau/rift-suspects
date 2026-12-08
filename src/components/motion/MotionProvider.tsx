"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Motion settings for the whole app: animations follow the OS "reduce motion" setting. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

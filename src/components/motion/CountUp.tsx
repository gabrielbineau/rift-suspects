"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect } from "react";

/**
 * Number that counts from 0 to `value`. Screen readers only get the final
 * text; the moving digits are hidden from them.
 */
export function CountUp({
  value,
  format,
  delay = 0,
  duration = 0.8,
}: {
  value: number;
  format: (n: number) => string;
  delay?: number;
  duration?: number;
}) {
  const reduced = useReducedMotion();
  const count = useMotionValue(reduced ? value : 0);
  const text = useTransform(count, (latest) => format(Math.round(latest)));

  useEffect(() => {
    if (reduced) {
      count.jump(value);
      return;
    }
    const controls = animate(count, value, {
      delay,
      duration,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [count, value, delay, duration, reduced]);

  return (
    <>
      <motion.span aria-hidden>{text}</motion.span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}

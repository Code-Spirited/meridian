import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

/**
 * A number that counts up to its value when it first appears (and to any new value later).
 * Screen readers get the real value straight away (sr-only); only the drawn digits animate.
 */
export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = value.toLocaleString();
      shown.current = value;
      return;
    }
    const controls = animate(shown.current, value, {
      duration: 0.9,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (v) => {
        el.textContent = Math.round(v).toLocaleString();
      },
      onComplete: () => {
        shown.current = value;
      },
    });
    return () => controls.stop();
  }, [value, reduce]);

  return (
    <span className={className}>
      <span className="sr-only">{value.toLocaleString()}</span>
      <span ref={ref} aria-hidden>
        {reduce ? value.toLocaleString() : '0'}
      </span>
    </span>
  );
}

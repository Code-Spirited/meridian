import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

/**
 * How an element enters when it scrolls into view:
 * - up / left / right / zoom: the element itself rises, slides or grows in;
 * - stagger: the cards of a list inside it come in one after another.
 */
export type RevealVariant = 'up' | 'left' | 'right' | 'zoom' | 'stagger';

/*
 * ONE shared "IntersectionObserver" (a browser feature that reports when an element enters
 * the screen) watches every Reveal on the page. One observer is cheaper than one per element.
 * When an element appears we set data-shown on it once, and CSS (index.css, "Scroll reveals")
 * plays the animation. No React re-render is needed.
 */
let observer: IntersectionObserver | null = null;

function sharedObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null; // very old browsers, tests
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.shown = '';
        observer?.unobserve(entry.target); // each element animates only once
      }
    },
    // Start a little before the element is fully on screen, so it never pops in late.
    { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
  );
  return observer;
}

type RevealProps = {
  children: ReactNode;
  variant?: RevealVariant;
  /** Wait this many milliseconds before starting (to stagger neighbours). */
  delay?: number;
  as?: ElementType;
  className?: string;
  id?: string;
};

/** Fades, slides and un-blurs its content the first time it scrolls into view. */
export function Reveal({
  children,
  variant = 'up',
  delay = 0,
  as: Tag = 'div',
  className,
  id,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = sharedObserver();
    if (!io) {
      el.dataset.shown = ''; // no observer available: just show the content
      return;
    }
    io.observe(el);
    return () => io.unobserve(el);
  }, []);

  const style = delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined;
  return (
    <Tag ref={ref} id={id} className={cn('reveal', `reveal-${variant}`, className)} style={style}>
      {children}
    </Tag>
  );
}

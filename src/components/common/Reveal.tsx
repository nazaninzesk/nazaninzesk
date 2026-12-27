import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Progressive-enhancement scroll reveal.
 * Server-rendered HTML and the first client render are fully visible, so content
 * never depends on JavaScript or motion. After hydration, Motion adds a brief
 * fade/slide when the block enters the viewport.
 */
export const Reveal = ({ children, className, delay = 0 }: RevealProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();
  const reducedMotion = useReducedMotion();

  useIsomorphicLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const prefersReduced =
      reducedMotion ??
      (typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (prefersReduced) return;
    if (typeof IntersectionObserver === "undefined") return;

    let cancelled = false;
    let observer: IntersectionObserver | null = null;

    const show = () => {
      if (cancelled) return;
      void controls.start({
        opacity: 1,
        y: 0,
        transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
      });
    };

    const rect = node.getBoundingClientRect();
    const isInInitialViewport = rect.top < window.innerHeight && rect.bottom > 0;
    void controls.set({ opacity: 0, y: isInInitialViewport ? 12 : 18 });

    if (isInInitialViewport) {
      show();
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            show();
            observer?.disconnect();
            observer = null;
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
      );
      observer.observe(node);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [controls, delay, reducedMotion]);

  return (
    <motion.div ref={ref} className={cn(className)}>
      {children}
    </motion.div>
  );
};

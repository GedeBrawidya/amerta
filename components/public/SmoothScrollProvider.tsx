"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { trackAmertaEvent } from "@/lib/analytics";

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollContextValue {
  scrollToId: (id: string) => void;
  scrollToY: (y: number) => void;
  scrollToTop: () => void;
  setLocked: (locked: boolean) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollToId: () => {},
  scrollToY: () => {},
  scrollToTop: () => {},
  setLocked: () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const trackedScroll60Ref = useRef(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouchOrMobile =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches ||
        window.innerWidth < 1024);

    if (!prefersReducedMotion && !isTouchOrMobile) {
      const lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);

      const updateRaf = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(updateRaf);
      gsap.ticker.lagSmoothing(0);

      const handleScrollDepth = () => {
        if (trackedScroll60Ref.current) return;
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        if (docHeight <= 0) return;
        const depth = window.scrollY / docHeight;
        if (depth >= 0.6) {
          trackedScroll60Ref.current = true;
          trackAmertaEvent("scroll_depth_60");
        }
      };

      window.addEventListener("scroll", handleScrollDepth, { passive: true });

      return () => {
        window.removeEventListener("scroll", handleScrollDepth);
        gsap.ticker.remove(updateRaf);
        lenis.destroy();
        lenisRef.current = null;
      };
    }

    const handleScrollDepth = () => {
      if (trackedScroll60Ref.current) return;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      if (window.scrollY / docHeight >= 0.6) {
        trackedScroll60Ref.current = true;
        trackAmertaEvent("scroll_depth_60");
      }
    };
    window.addEventListener("scroll", handleScrollDepth, { passive: true });
    return () => window.removeEventListener("scroll", handleScrollDepth);
  }, []);

  const scrollToId = useCallback((id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -20 });
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const scrollToY = useCallback((y: number) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(y);
    } else {
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  }, []);

  const scrollToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const setLocked = useCallback((locked: boolean) => {
    if (locked) {
      lenisRef.current?.stop();
      document.documentElement.style.overflow = "hidden";
      document.documentElement.style.overscrollBehavior = "none";
      document.body.style.overflow = "hidden";
      document.body.style.overscrollBehavior = "none";
    } else {
      document.documentElement.style.overflow = "";
      document.documentElement.style.overscrollBehavior = "";
      document.body.style.overflow = "";
      document.body.style.overscrollBehavior = "";
      lenisRef.current?.start();
    }
  }, []);

  return (
    <SmoothScrollContext.Provider
      value={{ scrollToId, scrollToY, scrollToTop, setLocked }}
    >
      {children}
    </SmoothScrollContext.Provider>
  );
}

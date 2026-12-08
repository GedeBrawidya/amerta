"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

interface WireframePrismProps {
  className?: string;
  rotationDelta?: number;
}

export function WireframePrism({
  className = "",
  rotationDelta = 65,
}: WireframePrismProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (!svgRef.current) return;
        gsap.to(svgRef.current, {
          rotation: rotationDelta,
          ease: "none",
          scrollTrigger: {
            trigger: svgRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.4,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: svgRef }
  );

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none will-change-transform ${className}`}
    >
      {/* Isometric outer & inner wireframe cube */}
      <polygon
        points="90,14 156,52 156,128 90,166 24,128 24,52"
        stroke="currentColor"
        strokeWidth="1"
      />
      <line x1="90" y1="14" x2="90" y2="90" stroke="currentColor" strokeWidth="1" />
      <line x1="156" y1="52" x2="90" y2="90" stroke="currentColor" strokeWidth="1" />
      <line x1="24" y1="52" x2="90" y2="90" stroke="currentColor" strokeWidth="1" />
      <line x1="90" y1="90" x2="90" y2="166" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
      <polygon
        points="90,42 132,66 132,114 90,138 48,114 48,66"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="0.9"
      />
    </svg>
  );
}

"use client";

import gsap from "gsap";
import { useCallback, useEffect, useRef, useState } from "react";

interface ScratchWindowProps {
  photoUrl: string;
  photoAlt: string;
  frameUrl: string;
}

export function ScratchWindow({
  photoUrl,
  photoAlt,
  frameUrl,
}: ScratchWindowProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const revealedRef = useRef(false);
  const strokeCountRef = useRef(0);
  const [revealed, setRevealed] = useState(false);

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || revealedRef.current) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(240, Math.round(rect.width));
    const height = Math.max(320, Math.round(rect.height));

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    // Fill with Muted Rattan Sand
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#E6D9C7";
    ctx.fillRect(0, 0, width, height);

    // Subtle cotton fiber speckles
    for (let i = 0; i < 420; i++) {
      const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const ry = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const x = Math.abs(rx) * width;
      const y = Math.abs(ry) * height;
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(194,147,75,0.09)" : "rgba(35,27,24,0.05)";
      ctx.fillRect(x, y, 2, 1);
    }

    // Center instructional prompt
    ctx.fillStyle = "rgba(35, 27, 24, 0.7)";
    ctx.font = 'italic 500 18px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Gosok di sini", width / 2, height * 0.52);

    ctx.fillStyle = "rgba(194, 147, 75, 0.85)";
    ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("USAP JENDELA PERLAHAN", width / 2, height * 0.58);
  }, []);

  useEffect(() => {
    initCanvas();
  }, [initCanvas]);

  const checkRevealProgress = useCallback(() => {
    if (revealedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const { width, height } = canvas;
    // Sample central arch area (where the window opening sits)
    const sx = Math.floor(width * 0.16);
    const sy = Math.floor(height * 0.14);
    const sw = Math.floor(width * 0.68);
    const sh = Math.floor(height * 0.72);
    if (sw <= 0 || sh <= 0) return;

    const imageData = ctx.getImageData(sx, sy, sw, sh).data;
    let transparent = 0;
    let total = 0;
    // Stride by 8 pixels for fast performance on mobile
    for (let i = 3; i < imageData.length; i += 32) {
      total++;
      if (imageData[i] < 128) transparent++;
    }

    const ratio = total > 0 ? transparent / total : 0;
    if (ratio > 0.45) {
      revealedRef.current = true;
      setRevealed(true);
      gsap.to(canvas, {
        opacity: 0,
        duration: 0.7,
        ease: "power2.out",
        onComplete: () => {
          canvas.style.pointerEvents = "none";
        },
      });
    }
  }, []);

  const scratchAt = useCallback(
    (clientX: number, clientY: number) => {
      if (revealedRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const y = ((clientY - rect.top) / rect.height) * canvas.height;

      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 56; // 28px radius

      if (lastPointRef.current) {
        ctx.beginPath();
        ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();

      lastPointRef.current = { x, y };
      strokeCountRef.current += 1;
      if (strokeCountRef.current % 4 === 0) {
        checkRevealProgress();
      }
    },
    [checkRevealProgress]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (revealedRef.current) return;
    isDrawingRef.current = true;
    lastPointRef.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || revealedRef.current) return;
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
    checkRevealProgress();
  };

  const handleForceReveal = () => {
    if (revealedRef.current || !canvasRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    gsap.to(canvasRef.current, {
      opacity: 0,
      duration: 0.65,
      ease: "power2.out",
      onComplete: () => {
        if (canvasRef.current) canvasRef.current.style.pointerEvents = "none";
      },
    });
  };

  return (
    <div className="flex flex-col items-center">
      <div
        ref={containerRef}
        className="relative aspect-[3/4] w-full max-w-[320px] select-none overflow-hidden"
      >
        {/* Couple photo beneath the arch opening */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoUrl}
          alt={photoAlt}
          className="absolute inset-0 z-10 h-full w-full object-cover sepia-[0.14] contrast-[1.03] brightness-[0.98]"
        />

        {/* Interactive scratch canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label="Gosok untuk membuka foto mempelai"
          className="absolute inset-0 z-20 h-full w-full touch-none cursor-crosshair"
        />

        {/* Dayak arch window frame overlay */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={frameUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 h-full w-full object-cover"
        />
      </div>

      {!revealed ? (
        <button
          type="button"
          onClick={handleForceReveal}
          className="mt-4 font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-[#C2934B] transition-colors hover:text-[#9B2C2C]"
        >
          Atau ketuk untuk membuka penuh
        </button>
      ) : null}
    </div>
  );
}

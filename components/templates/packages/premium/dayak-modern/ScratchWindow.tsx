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
  const innerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const revealedRef = useRef(false);
  const strokeCountRef = useRef(0);
  const [revealed, setRevealed] = useState(false);

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const inner = innerRef.current;
    if (!canvas || !inner || revealedRef.current) return;

    const rect = inner.getBoundingClientRect();
    const width = Math.max(180, Math.round(rect.width));
    const height = Math.max(240, Math.round(rect.height));

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#E6D9C7";
    ctx.fillRect(0, 0, width, height);

    // Subtle cotton fiber speckles
    for (let i = 0; i < 300; i++) {
      const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const ry = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const x = Math.abs(rx) * width;
      const y = Math.abs(ry) * height;
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(194,147,75,0.09)" : "rgba(35,27,24,0.04)";
      ctx.fillRect(x, y, 2, 1);
    }

    // Center instructional prompt
    ctx.fillStyle = "rgba(35, 27, 24, 0.72)";
    ctx.font = 'italic 500 17px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Gosok di sini", width / 2, height * 0.5);

    ctx.fillStyle = "rgba(194, 147, 75, 0.9)";
    ctx.font = '600 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("USAP PERLAHAN", width / 2, height * 0.58);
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
    if (width <= 0 || height <= 0) return;

    const imageData = ctx.getImageData(0, 0, width, height).data;
    let transparent = 0;
    let total = 0;
    for (let i = 3; i < imageData.length; i += 32) {
      total++;
      if (imageData[i] < 128) transparent++;
    }

    const ratio = total > 0 ? transparent / total : 0;
    if (ratio > 0.42) {
      revealedRef.current = true;
      setRevealed(true);
      gsap.to(canvas, {
        opacity: 0,
        duration: 0.65,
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
      ctx.lineWidth = 48;

      if (lastPointRef.current) {
        ctx.beginPath();
        ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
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
      <div className="relative aspect-[3/4] w-full max-w-[290px] select-none overflow-hidden">
        {/* Strictly clipped inside the inner Dayak arch opening */}
        <div
          ref={innerRef}
          className="absolute top-[11%] right-[16%] bottom-[11%] left-[16%] z-10 overflow-hidden rounded-t-full bg-[#E6D9C7]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl}
            alt={photoAlt}
            className="absolute inset-0 h-full w-full object-cover sepia-[0.12] contrast-[1.03] brightness-[0.98]"
          />

          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            aria-label="Gosok untuk membuka foto mempelai"
            className="absolute inset-0 z-20 h-full w-full touch-none cursor-crosshair"
          />
        </div>

        {/* Carved Dayak arch window frame overlay */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={frameUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none relative z-30 h-full w-full object-contain"
        />
      </div>

      {!revealed ? (
        <button
          type="button"
          onClick={handleForceReveal}
          className="mt-4 cursor-pointer font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-[#C2934B] transition-colors hover:text-[#9B2C2C]"
        >
          Atau ketuk untuk membuka penuh
        </button>
      ) : null}
    </div>
  );
}

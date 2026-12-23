"use client";

import jsQR from "jsqr";
import { Camera, CameraOff, RefreshCw, ScanLine, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<{ rawValue?: string }[]>;
}

interface BarcodeDetectorConstructorLike {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

export function playCheckInChime(kind: "success" | "vip" | "warn" = "success") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes =
      kind === "vip"
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === "warn"
        ? [330, 262]
        : [587.33, 880];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "warn" ? "triangle" : "sine";
      const start = ctx.currentTime + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Ignore audio context blocks
  }
}

interface GuestCameraScannerProps {
  onDetectCode: (rawCode: string) => void;
}

export function GuestCameraScanner({ onDetectCode }: GuestCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<{ code: string; ts: number }>({ code: "", ts: 0 });
  const onDetectRef = useRef(onDetectCode);

  useEffect(() => {
    onDetectRef.current = onDetectCode;
  }, [onDetectCode]);

  const [active, setActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusText, setStatusText] = useState("Arahkan kamera ke QR tamu");

  const emitCode = useCallback((raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const now = Date.now();
    if (
      trimmed !== lastScanRef.current.code ||
      now - lastScanRef.current.ts > 2200
    ) {
      lastScanRef.current = { code: trimmed, ts: now };
      onDetectRef.current(trimmed);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActive(false);
  }, []);

  const startCamera = useCallback(
    async (modeOverride?: "environment" | "user") => {
      const targetFacing = modeOverride ?? facingMode;
      stopCamera();
      setErrorMsg(null);
      setStatusText("Menyalakan kamera...");

      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg(
          "Browser ini belum mendukung akses kamera langsung. Gunakan tombol Upload Foto QR atau input kode di samping."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setActive(true);
        setStatusText("Kamera aktif — arahkan ke QR tamu");

        // Optional native BarcodeDetector accelerator (jsQR is always active as universal engine)
        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector?: BarcodeDetectorConstructorLike;
          }
        ).BarcodeDetector;
        let nativeDetector: BarcodeDetectorLike | null = null;
        if (DetectorCtor) {
          try {
            nativeDetector = new DetectorCtor({ formats: ["qr_code"] });
          } catch {
            nativeDetector = null;
          }
        }

        if (!canvasRef.current) {
          canvasRef.current = document.createElement("canvas");
        }
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        let busy = false;
        let frameCount = 0;

        const scanFrame = async () => {
          const video = videoRef.current;
          if (!streamRef.current || !video) return;

          if (!busy && video.readyState >= 2 && video.videoWidth > 0) {
            busy = true;
            frameCount++;
            try {
              let decodedText: string | undefined;

              // 1) Try native BarcodeDetector first when available
              if (nativeDetector) {
                const barcodes = await nativeDetector
                  .detect(video)
                  .catch(() => []);
                decodedText = barcodes[0]?.rawValue?.trim();
              }

              // 2) Universal jsQR fallback/engine (runs on every browser: Chrome, Firefox, Safari, iOS, Linux)
              if (!decodedText && ctx && frameCount % 2 === 0) {
                const vw = video.videoWidth;
                const vh = video.videoHeight;
                const targetW = Math.min(vw, 640);
                const scale = targetW / vw;
                const targetH = Math.round(vh * scale);

                if (canvas.width !== targetW || canvas.height !== targetH) {
                  canvas.width = targetW;
                  canvas.height = targetH;
                }
                ctx.drawImage(video, 0, 0, targetW, targetH);
                const imageData = ctx.getImageData(0, 0, targetW, targetH);
                const qr = jsQR(imageData.data, targetW, targetH, {
                  inversionAttempts: "attemptBoth",
                });
                if (qr?.data) {
                  decodedText = qr.data.trim();
                }
              }

              if (decodedText) {
                emitCode(decodedText);
              }
            } catch {
              // Ignore single-frame decode errors
            } finally {
              busy = false;
            }
          }

          rafRef.current = window.requestAnimationFrame(() => {
            void scanFrame();
          });
        };

        rafRef.current = window.requestAnimationFrame(() => {
          void scanFrame();
        });
      } catch {
        setErrorMsg(
          "Izin kamera ditolak atau perangkat tidak memiliki kamera. Anda bisa pakai tombol Upload Foto QR atau ketik kode / nama tamu."
        );
        stopCamera();
      }
    },
    [emitCode, facingMode, stopCamera]
  );

  const handleFlipCamera = () => {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    if (active) {
      void startCamera(next);
    }
  };

  // Decode uploaded QR image/screenshot directly using jsQR
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErrorMsg(null);
    try {
      const imgUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const maxDim = 1024;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(
              0,
              0,
              canvas.width,
              canvas.height
            );
            const qr = jsQR(imageData.data, canvas.width, canvas.height, {
              inversionAttempts: "attemptBoth",
            });
            if (qr?.data) {
              emitCode(qr.data);
            } else {
              setErrorMsg(
                "QR Code tidak terbaca pada gambar tersebut. Pastikan gambar jelas dan tidak terpotong."
              );
            }
          }
        } finally {
          URL.revokeObjectURL(imgUrl);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(imgUrl);
        setErrorMsg("Gagal membaca file gambar.");
      };
      img.src = imgUrl;
    } catch {
      setErrorMsg("Gagal memproses gambar QR.");
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#1C4D3C]/25 bg-[#092119] text-[#E7DCCC]">
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          className={`h-full w-full object-cover ${
            active ? "opacity-100" : "opacity-0"
          }`}
        />

        {!active ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#A27A41]/40 bg-white/5 text-[#D4B483]">
              <Camera className="h-5 w-5" />
            </div>
            <p className="mt-3 font-serif text-lg font-medium text-white">
              Scanner Kamera QR Tamu
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#E7DCCC]/75">
              Bekerja di semua browser (HP &amp; laptop). Arahkan ke E-Ticket QR
              tamu untuk check-in otomatis.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => void startCamera()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#A27A41] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#b58a4d]"
              >
                <Camera className="h-4 w-4" />
                Aktifkan Kamera
              </button>
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/20">
                <Upload className="h-4 w-4" />
                Scan dari Gambar
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleImageUpload(e)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        ) : (
          <>
            {/* Viewfinder Corners */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8">
              <div className="relative h-52 w-52 max-h-full max-w-full rounded-xl border border-white/25 shadow-[0_0_0_9999px_rgba(9,33,25,0.4)]">
                <span className="absolute -left-0.5 -top-0.5 h-6 w-6 rounded-tl-xl border-l-3 border-t-3 border-[#D4B483]" />
                <span className="absolute -right-0.5 -top-0.5 h-6 w-6 rounded-tr-xl border-r-3 border-t-3 border-[#D4B483]" />
                <span className="absolute -bottom-0.5 -left-0.5 h-6 w-6 rounded-bl-xl border-b-3 border-l-3 border-[#D4B483]" />
                <span className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-br-xl border-b-3 border-r-3 border-[#D4B483]" />
                <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 items-center justify-center text-[#D4B483]">
                  <ScanLine className="h-5 w-5 animate-pulse" />
                </div>
              </div>
            </div>

            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#092119]/85 px-3 py-2 text-xs backdrop-blur-md">
              <span className="flex items-center gap-2 text-[#E7DCCC]">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {statusText}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  className="inline-flex items-center gap-1 rounded-md border border-white/20 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/10"
                  title="Ganti kamera depan/belakang"
                >
                  <RefreshCw className="h-3 w-3" />
                  Balik
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1 rounded-md border border-white/20 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/10"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  Tutup
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {errorMsg && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

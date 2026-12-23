"use client";

import React, { useMemo } from "react";

/**
 * Pure TypeScript ISO/IEC 18004 QR Code Matrix Generator (Versions 1–6, ECC-L, Byte mode).
 * Zero external dependencies — works offline & renders razor-sharp SVG / downloadable PNG.
 */

interface VersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  eccPerBlock: number;
  numBlocks: number;
  hasAlignment: boolean;
}

const VERSION_SPECS: readonly VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, eccPerBlock: 7, numBlocks: 1, hasAlignment: false },
  { version: 2, size: 25, dataCodewords: 34, eccPerBlock: 10, numBlocks: 1, hasAlignment: true },
  { version: 3, size: 29, dataCodewords: 55, eccPerBlock: 15, numBlocks: 1, hasAlignment: true },
  { version: 4, size: 33, dataCodewords: 80, eccPerBlock: 20, numBlocks: 1, hasAlignment: true },
  { version: 5, size: 37, dataCodewords: 108, eccPerBlock: 26, numBlocks: 1, hasAlignment: true },
  { version: 6, size: 41, dataCodewords: 136, eccPerBlock: 18, numBlocks: 2, hasAlignment: true },
];

// GF(256) log/exp tables with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsComputeRemainder(data: Uint8Array, eccLen: number): Uint8Array {
  const gen = rsGeneratorPoly(eccLen);
  const rem = new Uint8Array(eccLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[eccLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < eccLen; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

function computeFormatBits(mask: number): number {
  // ECC Level L = 0b01
  const data = (0b01 << 3) | (mask & 0b111);
  let rem = data << 10;
  for (let bit = 14; bit >= 10; bit--) {
    if ((rem >> bit) & 1) {
      rem ^= 0x537 << (bit - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function maskPredicate(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function scorePenalty(modules: boolean[][]): number {
  const n = modules.length;
  let penalty = 0;

  // Rule 1: 5+ consecutive same-color modules in row/col
  for (let r = 0; r < n; r++) {
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c++) {
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = modules[r][c];
      if (
        v === modules[r][c + 1] &&
        v === modules[r + 1][c] &&
        v === modules[r + 1][c + 1]
      ) {
        penalty += 3;
      }
    }
  }

  return penalty;
}

export function generateQrMatrix(text: string): boolean[][] {
  const rawBytes = new TextEncoder().encode(text || "ELVE");
  // Max bytes in v6 ECC-L is 134 bytes (136 - 2 header bytes)
  const payload =
    rawBytes.length > 134 ? rawBytes.slice(0, 134) : rawBytes;

  const spec =
    VERSION_SPECS.find((s) => payload.length + 2 <= s.dataCodewords) ??
    VERSION_SPECS[VERSION_SPECS.length - 1];

  // Build bit stream: 0100 (4 bits) + len (8 bits) + payload + terminator + pad bytes
  const totalDataBits = spec.dataCodewords * 8;
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (let i = 0; i < payload.length; i++) {
    pushBits(payload[i], 8);
  }
  const terminatorLen = Math.min(4, totalDataBits - bits.length);
  pushBits(0, terminatorLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(spec.dataCodewords);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | bits[i * 8 + j];
    }
    dataBytes[i] = b;
  }
  const padBytes = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < spec.dataCodewords; i++, p++) {
    dataBytes[i] = padBytes[p % 2];
  }

  // Reed-Solomon blocks & interleaving
  const blockSize = spec.dataCodewords / spec.numBlocks;
  const dataBlocks: Uint8Array[] = [];
  const eccBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.numBlocks; b++) {
    const slice = dataBytes.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(slice);
    eccBlocks.push(rsComputeRemainder(slice, spec.eccPerBlock));
  }

  const finalCodewords: number[] = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.numBlocks; b++) {
      finalCodewords.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < spec.eccPerBlock; i++) {
    for (let b = 0; b < spec.numBlocks; b++) {
      finalCodewords.push(eccBlocks[b][i]);
    }
  }

  const allBits: number[] = [];
  for (const cw of finalCodewords) {
    for (let i = 7; i >= 0; i--) {
      allBits.push((cw >> i) & 1);
    }
  }

  const n = spec.size;
  const baseModules: boolean[][] = Array.from({ length: n }, () =>
    Array<boolean>(n).fill(false)
  );
  const isFunction: boolean[][] = Array.from({ length: n }, () =>
    Array<boolean>(n).fill(false)
  );

  const setFunction = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    baseModules[r][c] = dark;
    isFunction[r][c] = true;
  };

  // Finder patterns + 1-module white separator
  const drawFinder = (topR: number, leftC: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = topR + dr;
        const c = leftC + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunction(r, c, inOuter && (onBorder || inCenter));
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Alignment pattern at (n - 7, n - 7) for v2..v6
  if (spec.hasAlignment) {
    const cr = n - 7;
    const cc = n - 7;
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFunction(cr + dr, cc + dc, dist !== 1);
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    if (!isFunction[6][i]) setFunction(6, i, i % 2 === 0);
    if (!isFunction[i][6]) setFunction(i, 6, i % 2 === 0);
  }

  // Dark module & reserve format info slots
  setFunction(n - 8, 8, true);
  for (let i = 0; i <= 8; i++) {
    if (!isFunction[8][i]) setFunction(8, i, false);
    if (!isFunction[i][8]) setFunction(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    if (!isFunction[8][n - 1 - i]) setFunction(8, n - 1 - i, false);
  }
  for (let i = 0; i < 7; i++) {
    if (!isFunction[n - 1 - i][8]) setFunction(n - 1 - i, 8, false);
  }

  // Place data bits in 2-column zig-zag
  let bitIdx = 0;
  let upward = true;
  for (let rightCol = n - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5;
    for (let step = 0; step < n; step++) {
      const r = upward ? n - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = rightCol - dx;
        if (!isFunction[r][c]) {
          const dark = bitIdx < allBits.length ? allBits[bitIdx] === 1 : false;
          baseModules[r][c] = dark;
          bitIdx++;
        }
      }
    }
    upward = !upward;
  }

  const writeFormatInfo = (grid: boolean[][], mask: number) => {
    const fmt = computeFormatBits(mask);
    const bit = (i: number) => ((fmt >> i) & 1) === 1;

    // Top-left
    const tlCoords: [number, number, number][] = [
      [8, 0, 14],
      [8, 1, 13],
      [8, 2, 12],
      [8, 3, 11],
      [8, 4, 10],
      [8, 5, 9],
      [8, 7, 8],
      [8, 8, 7],
      [7, 8, 6],
      [5, 8, 5],
      [4, 8, 4],
      [3, 8, 3],
      [2, 8, 2],
      [1, 8, 1],
      [0, 8, 0],
    ];
    for (const [r, c, b] of tlCoords) grid[r][c] = bit(b);

    // Bottom-left & top-right
    for (let i = 0; i < 7; i++) {
      grid[n - 1 - i][8] = bit(14 - i);
    }
    for (let i = 0; i < 8; i++) {
      grid[8][n - 8 + i] = bit(7 - i);
    }
  };

  // Pick lowest-penalty mask out of 0..7
  let bestGrid = baseModules;
  let bestScore = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = baseModules.map((row, r) =>
      row.map((val, c) =>
        isFunction[r][c] ? val : val !== maskPredicate(mask, r, c)
      )
    );
    writeFormatInfo(candidate, mask);
    const score = scorePenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }

  return bestGrid;
}

export function generateGuestTicketCode(seed?: string): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  if (seed) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    let code = "";
    let h = hash >>> 0;
    for (let i = 0; i < 6; i++) {
      code += alphabet[(h + i * 7) % alphabet.length];
      h = Math.floor(h / 19) ^ (h << 3);
      h >>>= 0;
    }
    return `ELV-${code}`;
  }
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `ELV-${out}`;
}

interface QrCodeSvgProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  quietZone?: number;
  className?: string;
}

export function QrCodeSvg({
  value,
  size = 200,
  fgColor = "#000000",
  bgColor = "#FFFFFF",
  quietZone = 4,
  className = "",
}: QrCodeSvgProps) {
  const matrix = useMemo(() => generateQrMatrix(value), [value]);
  const n = matrix.length;
  const total = n + quietZone * 2;

  const pathData = useMemo(() => {
    let d = "";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c]) {
          d += `M${c + quietZone},${r + quietZone}h1v1h-1z`;
        }
      }
    }
    return d;
  }, [matrix, n, quietZone]);

  return (
    <svg
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR Code ${value}`}
      className={className}
    >
      <rect width={total} height={total} fill={bgColor} />
      <path d={pathData} fill={fgColor} />
    </svg>
  );
}

export function downloadQrTicketPng(opts: {
  qrValue: string;
  guestName: string;
  coupleLabel: string;
  code: string;
  metaLine?: string;
  filename?: string;
}) {
  const matrix = generateQrMatrix(opts.qrValue);
  const n = matrix.length;
  const quiet = 4;
  const qrSize = 420;
  const cardW = 640;
  const cardH = 820;

  const canvas = document.createElement("canvas");
  canvas.width = cardW;
  canvas.height = cardH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Warm luxury card background
  ctx.fillStyle = "#F7F3EC";
  ctx.fillRect(0, 0, cardW, cardH);

  // Dark header band
  ctx.fillStyle = "#092119";
  ctx.fillRect(0, 0, cardW, 148);

  ctx.fillStyle = "#A27A41";
  ctx.font = "600 16px monospace";
  ctx.textAlign = "center";
  ctx.fillText("E-TICKET QR TAMU UNDANGAN", cardW / 2, 54);

  ctx.fillStyle = "#E7DCCC";
  ctx.font = "600 32px Georgia, serif";
  ctx.fillText(opts.coupleLabel, cardW / 2, 104);

  // White QR frame
  const qrX = (cardW - qrSize) / 2;
  const qrY = 186;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);
  ctx.strokeStyle = "#DDD2C1";
  ctx.lineWidth = 2;
  ctx.strokeRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);

  const cell = qrSize / (n + quiet * 2);
  ctx.fillStyle = "#000000";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(
          Math.floor(qrX + (c + quiet) * cell),
          Math.floor(qrY + (r + quiet) * cell),
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }

  // Guest name & code footer
  ctx.fillStyle = "#5B6B58";
  ctx.font = "600 15px sans-serif";
  ctx.fillText("KEPADA YTH.", cardW / 2, 668);

  ctx.fillStyle = "#092119";
  ctx.font = "700 28px Georgia, serif";
  ctx.fillText(opts.guestName.slice(0, 34), cardW / 2, 706);

  if (opts.metaLine) {
    ctx.fillStyle = "#A27A41";
    ctx.font = "600 17px sans-serif";
    ctx.fillText(opts.metaLine, cardW / 2, 742);
  }

  ctx.fillStyle = "#1C4D3C";
  ctx.font = "700 18px monospace";
  ctx.fillText(`KODE: ${opts.code}`, cardW / 2, 782);

  const link = document.createElement("a");
  link.download =
    opts.filename ??
    `tiket-qr-${opts.guestName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

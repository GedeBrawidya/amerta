"use client";

import { Search } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Button, Field, Input } from "./ui";

interface ImageUploadFieldProps {
  label: string;
  helper?: string;
  value: string;
  onChange: (url: string) => void;
  folder: "catalog" | "brand" | "hero" | "reviews";
  placeholder?: string;
}

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

async function compressImageIfNeeded(file: File): Promise<File> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Format gambar harus JPG, PNG, atau WebP.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Ukuran gambar sebelum kompresi maksimal 5 MB.");
  }

  return new Promise((resolve) => {
    const img = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "");
          resolve(new File([blob], `${baseName}.webp`, { type: "image/webp" }));
        },
        "image/webp",
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export function ImageUploadField({
  label,
  helper,
  value,
  onChange,
  folder,
  placeholder = "/images/... atau https://...",
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const processed = await compressImageIfNeeded(file);
      const fd = new FormData();
      fd.append("file", processed);
      fd.append("folder", folder);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || "Upload gagal.");
      }
      onChange(json.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah file.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <Field label={label} helper={helper} error={error ?? undefined}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-[var(--adm-border)] bg-[var(--adm-surface-subtle)]">
          {value ? (
            <Image
              src={value}
              alt={label}
              fill
              unoptimized
              sizes="48px"
              className="object-cover"
            />
          ) : (
            <Search
              className="h-4 w-4 text-[var(--adm-text-muted)] opacity-40"
              aria-hidden="true"
            />
          )}
        </div>

        <Input
          type="text"
          value={value}
          onChange={(e) => {
            if (error) setError(null);
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          className="flex-1"
        />

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => handleFileChange(e.target.files?.[0])}
          className="hidden"
        />

        <Button
          variant="secondary"
          loading={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? "Mengunggah..." : "Unggah"}
        </Button>
      </div>
    </Field>
  );
}

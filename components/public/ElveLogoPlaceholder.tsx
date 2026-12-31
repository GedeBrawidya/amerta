import Image from "next/image";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";

interface ElveLogoPlaceholderProps {
  variant?: "light" | "dark";
  label?: string;
  compact?: boolean;
  className?: string;
}

export function ElveLogoPlaceholder({
  variant = "dark",
  label,
  compact = false,
  className = "",
}: ElveLogoPlaceholderProps) {
  const isDark = variant === "dark";
  const logoSrc = isDark
    ? BRAND_LOGOS.darkTransparent
    : BRAND_LOGOS.lightTransparent;

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-2.5 p-4 text-center select-none ${
        isDark
          ? "bg-[radial-gradient(circle_at_50%_40%,#173d2f_0%,#092119_100%)] text-[#E8DFCE]/70"
          : "bg-[radial-gradient(circle_at_50%_40%,#f8f5ee_0%,#ebe4d6_100%)] text-[#092119]/60"
      } ${className}`}
    >
      <div
        className={`relative w-full ${
          compact ? "max-w-[70%]" : "max-w-[52%] min-w-[72px]"
        } aspect-[16/9]`}
      >
        <Image
          src={logoSrc}
          alt={BRAND_NAME}
          fill
          unoptimized
          sizes={compact ? "80px" : "180px"}
          className="object-contain opacity-90"
        />
      </div>
      {label ? (
        <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] opacity-80">
          {label}
        </span>
      ) : null}
    </div>
  );
}

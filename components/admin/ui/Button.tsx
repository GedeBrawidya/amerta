"use client";

import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--adm-primary)] text-white border border-transparent hover:bg-[var(--adm-primary-hover)] disabled:bg-[#8a9a92] disabled:text-white",
  secondary:
    "bg-[var(--adm-surface)] text-[var(--adm-text)] border border-[var(--adm-border-strong)] hover:bg-[var(--adm-surface-subtle)] disabled:opacity-50",
  ghost:
    "bg-transparent text-[var(--adm-text-muted)] border border-transparent hover:bg-[var(--adm-surface-subtle)] hover:text-[var(--adm-text)] disabled:opacity-50",
  danger:
    "bg-[var(--adm-danger)] text-white border border-transparent hover:bg-[#912018] disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-[14px]",
};

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--adm-primary)] disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

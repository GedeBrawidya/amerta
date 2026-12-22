"use client";

import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

interface FieldWrapperProps {
  label?: string;
  helper?: string;
  error?: string;
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Field({
  label,
  helper,
  error,
  htmlFor,
  required,
  children,
  className = "",
}: FieldWrapperProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label ? (
        <label
          htmlFor={htmlFor}
          className="block text-[13px] font-medium text-[var(--adm-text)]"
        >
          {label}
          {required ? (
            <span className="ml-0.5 text-[var(--adm-danger)]" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-[12px] font-medium text-[var(--adm-danger)]">
          {error}
        </p>
      ) : helper ? (
        <p className="text-[12px] text-[var(--adm-text-muted)]">{helper}</p>
      ) : null}
    </div>
  );
}

const CONTROL_BASE =
  "w-full rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-3 text-[14px] text-[var(--adm-text)] placeholder:text-[#7a847d] transition-colors duration-150 focus:border-[var(--adm-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--adm-primary)]/20 disabled:cursor-not-allowed disabled:bg-[var(--adm-surface-subtle)] disabled:text-[var(--adm-text-muted)]";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({ className = "", hasError, ...rest }: InputProps) {
  return (
    <input
      className={`${CONTROL_BASE} h-10 ${
        hasError ? "border-[var(--adm-danger)]" : ""
      } ${className}`}
      {...rest}
    />
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export function Textarea({ className = "", hasError, ...rest }: TextareaProps) {
  return (
    <textarea
      className={`${CONTROL_BASE} py-2.5 ${
        hasError ? "border-[var(--adm-danger)]" : ""
      } ${className}`}
      {...rest}
    />
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export function Select({ className = "", hasError, ...rest }: SelectProps) {
  return (
    <select
      className={`${CONTROL_BASE} h-10 pr-8 ${
        hasError ? "border-[var(--adm-danger)]" : ""
      } ${className}`}
      {...rest}
    />
  );
}

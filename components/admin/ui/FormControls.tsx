"use client";

import { Check, ChevronDown } from "lucide-react";
import {
  Children,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

interface FieldWrapperProps {
  label?: string;
  helper?: string;
  error?: string;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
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
  "w-full rounded-[10px] border border-[var(--adm-border)] bg-[var(--adm-input-bg)] px-3.5 text-[14px] text-[var(--adm-text)] placeholder:text-[#8a948e] transition-all duration-150 hover:border-[var(--adm-border-strong)] focus:border-[var(--adm-primary)] focus:bg-[var(--adm-surface)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--adm-primary)]/12 disabled:cursor-not-allowed disabled:bg-[var(--adm-surface-subtle)] disabled:text-[var(--adm-text-muted)]";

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

interface SelectOption {
  value: string;
  label: string;
}

function extractOptions(children: ReactNode): SelectOption[] {
  const result: SelectOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === "option") {
      const el = child as ReactElement<{
        value?: string | number;
        children?: ReactNode;
      }>;
      const label =
        typeof el.props.children === "string" ||
        typeof el.props.children === "number"
          ? String(el.props.children)
          : Children.toArray(el.props.children).join("");
      const value =
        el.props.value !== undefined ? String(el.props.value) : label;
      result.push({ value, label });
    }
  });
  return result;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export function Select({
  className = "",
  hasError,
  children,
  value,
  defaultValue,
  onChange,
  disabled,
  name,
  id,
  "aria-label": ariaLabel,
  ...rest
}: SelectProps) {
  const options = useMemo(() => extractOptions(children), [children]);
  const isControlled = value !== undefined;
  const [internalVal, setInternalVal] = useState(
    defaultValue !== undefined ? String(defaultValue) : options[0]?.value ?? ""
  );
  const currentValue = isControlled ? String(value) : internalVal;

  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption =
    options.find((opt) => opt.value === currentValue) ?? options[0];

  const commitValue = (nextVal: string) => {
    if (!isControlled) setInternalVal(nextVal);
    if (onChange) {
      const syntheticEvent = {
        target: { value: nextVal, name: name ?? "" },
        currentTarget: { value: nextVal, name: name ?? "" },
      } as React.ChangeEvent<HTMLSelectElement>;
      onChange(syntheticEvent);
    }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((curr) => (curr + 1) % Math.max(options.length, 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((curr) =>
          curr <= 0 ? Math.max(options.length - 1, 0) : curr - 1
        );
      } else if (e.key === "Enter" && activeIdx >= 0 && options[activeIdx]) {
        e.preventDefault();
        commitValue(options[activeIdx].value);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  });

  // Fallback to native select only if react-hook-form attaches a ref directly (not typical in React 19 prop flow)
  if ("onBlur" in rest && rest.onBlur && !isControlled) {
    return (
      <select
        id={id}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        disabled={disabled}
        aria-label={ariaLabel}
        className={`${CONTROL_BASE} h-10 pr-8 ${
          hasError ? "border-[var(--adm-danger)]" : ""
        } ${className}`}
        {...rest}
      >
        {children}
      </select>
    );
  }

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          setOpen((curr) => {
            const next = !curr;
            if (next) {
              setActiveIdx(
                Math.max(
                  0,
                  options.findIndex((o) => o.value === currentValue)
                )
              );
            }
            return next;
          });
        }}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-[10px] border px-3.5 text-left text-[14px] text-[var(--adm-text)] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--adm-primary)]/12 disabled:cursor-not-allowed disabled:bg-[var(--adm-surface-subtle)] disabled:text-[var(--adm-text-muted)] ${
          hasError
            ? "border-[var(--adm-danger)] bg-[var(--adm-surface)]"
            : open
              ? "border-[var(--adm-primary)] bg-[var(--adm-surface)] ring-2 ring-[var(--adm-primary)]/12"
              : "border-[var(--adm-border)] bg-[var(--adm-input-bg)] hover:border-[var(--adm-border-strong)]"
        }`}
      >
        <span className="truncate font-medium">
          {selectedOption?.label ?? "Pilih..."}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--adm-text-muted)] transition-transform duration-150 ${
            open ? "rotate-180 text-[var(--adm-primary)]" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <ul
          role="listbox"
          className="absolute left-0 z-40 mt-1.5 max-h-60 w-full min-w-[180px] overflow-y-auto rounded-[12px] border border-[var(--adm-border)] bg-[var(--adm-surface)] p-1.5 shadow-[var(--adm-shadow-md)]"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === currentValue;
            const isActive = idx === activeIdx;
            return (
              <li key={`${opt.value}-${idx}`} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => commitValue(opt.value)}
                  className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] transition-colors ${
                    isSelected
                      ? "bg-[#edf3f0] font-semibold text-[var(--adm-primary)]"
                      : isActive
                        ? "bg-[var(--adm-surface-subtle)] text-[var(--adm-text)]"
                        : "font-normal text-[var(--adm-text)] hover:bg-[var(--adm-surface-subtle)]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected ? (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[var(--adm-primary)]"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

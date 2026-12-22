"use client";

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel = "Filter",
  className = "",
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex gap-1 overflow-x-auto border-b border-[var(--adm-border)] no-scrollbar ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-[14px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--adm-primary)] ${
              active
                ? "font-semibold text-[var(--adm-text)]"
                : "font-medium text-[var(--adm-text-muted)] hover:text-[var(--adm-text)]"
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" ? (
              <span
                className={`rounded-[6px] px-1.5 py-0.5 text-[12px] font-medium tabular-nums leading-none ${
                  active
                    ? "bg-[var(--adm-primary)] text-white"
                    : "bg-[var(--adm-surface-subtle)] text-[var(--adm-text-muted)]"
                }`}
              >
                {item.count}
              </span>
            ) : null}
            {active ? (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] rounded-t-full bg-[var(--adm-primary)]"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

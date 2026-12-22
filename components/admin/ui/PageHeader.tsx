"use client";

import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  leading,
  actions,
}: {
  title: string;
  description?: string;
  leading?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="amerta-admin-card flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {leading ? <div className="shrink-0">{leading}</div> : null}
        <div className="min-w-0">
          <h1 className="truncate font-poppins text-[22px] font-semibold leading-tight tracking-[-0.022em] text-[var(--adm-text)] sm:text-[24px]">
            {title}
          </h1>
          {description ? (
            <p className="mt-0.5 text-[13px] text-[var(--adm-text-muted)] sm:text-[14px]">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}

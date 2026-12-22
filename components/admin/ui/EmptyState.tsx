"use client";

import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[8px] border border-dashed border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-6 py-10 text-center">
      <p className="text-[14px] font-semibold text-[var(--adm-text)]">
        {title}
      </p>
      {description ? (
        <p className="mx-auto mt-1 max-w-md text-[13px] text-[var(--adm-text-muted)]">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

"use client";

import type { ReactNode } from "react";

export function TableWrapper({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`w-full overflow-x-auto rounded-[12px] border border-[var(--adm-border)] bg-[var(--adm-surface)] shadow-[var(--adm-shadow-sm)] ${className}`}
    >
      <table className="w-full border-collapse text-left text-[14px]">
        {children}
      </table>
    </div>
  );
}

export function Th({
  children,
  className = "",
  align = "left",
}: {
  children?: ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}) {
  const alignClass =
    align === "right"
      ? "text-right"
      : align === "center"
        ? "text-center"
        : "text-left";
  return (
    <th
      scope="col"
      className={`whitespace-nowrap border-b border-[var(--adm-border)] bg-[var(--adm-surface-subtle)] px-4 py-3 text-[12px] font-medium text-[var(--adm-text-muted)] ${alignClass} ${className}`}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className = "",
  align = "left",
}: {
  children?: ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}) {
  const alignClass =
    align === "right"
      ? "text-right"
      : align === "center"
        ? "text-center"
        : "text-left";
  return (
    <td
      className={`border-b border-[var(--adm-border)] px-4 py-3 align-middle text-[14px] text-[var(--adm-text)] ${alignClass} ${className}`}
    >
      {children}
    </td>
  );
}

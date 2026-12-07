"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: string;
  align?: "left" | "right" | "center";
  widthClass?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
  headerSlot?: React.ReactNode;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  onRowClick,
  emptyState,
  headerSlot,
  className,
}: DataTableProps<T>) {
  if (data.length === 0 && emptyState) {
    return (
      <div
        className={cn(
          "rounded-2xl border border-[#eae8e1] bg-white shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)] overflow-hidden",
          className
        )}
      >
        {headerSlot}
        {emptyState}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-[#eae8e1] bg-white shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)] overflow-hidden",
        className
      )}
    >
      {headerSlot}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#efede7] bg-[#faf9f6]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    "px-5 py-3 text-[12px] font-medium text-[#75787c] whitespace-nowrap",
                    col.align === "right" && "text-right",
                    col.align === "center" && "text-center",
                    col.widthClass
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f2f0ea]">
            {data.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "transition-colors duration-100",
                  onRowClick
                    ? "cursor-pointer hover:bg-[#faf9f5]"
                    : "hover:bg-[#faf9f5]/70"
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-5 py-3.5 text-[13.5px] text-[#1c1d1f] align-middle",
                      col.align === "right" && "text-right",
                      col.align === "center" && "text-center",
                      col.widthClass
                    )}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

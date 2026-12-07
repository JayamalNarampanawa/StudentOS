"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);

  const handlePageSelect = (nextPage: number) => {
    onPageChange(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const pages: number[] = [];
  for (let i = 1; i <= totalPages; i += 1) {
    pages.push(i);
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-1 py-1",
        className
      )}
    >
      <p className="text-[13px] text-[#75787c] tabular-nums">
        Showing <span className="font-medium text-[#1c1d1f]">{start}</span> to{" "}
        <span className="font-medium text-[#1c1d1f]">{end}</span> of{" "}
        <span className="font-medium text-[#1c1d1f]">{totalItems}</span> results
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => handlePageSelect(currentPage - 1)}
            aria-label="Previous page"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#eae8e1] bg-white text-[#5c5f62] hover:bg-[#faf9f6] hover:text-[#1c1d1f] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {pages.map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => handlePageSelect(page)}
              aria-current={page === currentPage ? "page" : undefined}
              className={cn(
                "inline-flex h-8 min-w-[32px] px-2 items-center justify-center rounded-full text-[13px] font-medium tabular-nums transition-colors cursor-pointer",
                page === currentPage
                  ? "bg-[#1d6b52] text-white border border-[#1d6b52]"
                  : "border border-[#eae8e1] bg-white text-[#5c5f62] hover:bg-[#faf9f6] hover:text-[#1c1d1f]"
              )}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => handlePageSelect(currentPage + 1)}
            aria-label="Next page"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#eae8e1] bg-white text-[#5c5f62] hover:bg-[#faf9f6] hover:text-[#1c1d1f] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

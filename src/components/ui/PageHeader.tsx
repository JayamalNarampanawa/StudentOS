"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  meta?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  meta,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1c1d1f] leading-7">
            {title}
          </h1>
          {meta && (
            <span className="hidden sm:inline-flex items-center rounded-full bg-[#fdf1e8] px-2.5 py-0.5 text-[12px] font-medium text-[#c25e22] tabular-nums">
              {meta}
            </span>
          )}
        </div>
        {description && (
          <p className="mt-0.5 text-[13.5px] text-[#75787c] leading-5">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

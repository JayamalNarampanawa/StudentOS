"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-14 text-center",
        className
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e6e6e0] bg-[#f7f7f5] text-[#71717a]">
        {icon}
      </div>
      <h3 className="mt-4 text-[14.5px] font-medium text-[#18181b]">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-[#71717a] leading-5">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

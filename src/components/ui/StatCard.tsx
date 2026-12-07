"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  trendTone?: "positive" | "neutral" | "attention";
  helper?: string;
  className?: string;
}

const trendToneClasses = {
  positive: "bg-[#edf4f1] text-[#1b4d3e]",
  neutral: "bg-[#f2f2ee] text-[#52525b]",
  attention: "bg-[#fef7ec] text-[#b45309]",
};

export function StatCard({
  label,
  value,
  icon,
  trend,
  trendTone = "neutral",
  helper,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[#e6e6e0] bg-white p-5 transition-colors duration-150",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e6e6e0] bg-[#f7f7f5] text-[#1b4d3e]">
          {icon}
        </div>
        {trend && (
          <span
            className={cn(
              "inline-flex items-center rounded-md px-2 py-0.5 text-[11.5px] font-medium tabular-nums",
              trendToneClasses[trendTone]
            )}
          >
            {trend}
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="text-[13px] font-normal text-[#71717a]">{label}</p>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <p className="text-[24px] font-semibold tracking-[-0.02em] text-[#18181b] tabular-nums leading-8">
            {value}
          </p>
          {helper && (
            <span className="text-[12px] text-[#71717a] truncate">{helper}</span>
          )}
        </div>
      </div>
    </div>
  );
}

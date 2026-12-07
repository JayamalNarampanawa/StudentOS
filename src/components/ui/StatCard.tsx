"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type StatIconTone = "peach" | "emerald" | "charcoal" | "mint" | "sky";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconTone?: StatIconTone;
  trend?: string;
  trendTone?: "positive" | "neutral" | "attention" | "peach";
  helper?: string;
  className?: string;
}

const iconToneClasses: Record<StatIconTone, string> = {
  peach: "bg-[#fdf1e8] text-[#d97736]",
  emerald: "bg-[#e7f3ee] text-[#1d6b52]",
  charcoal: "bg-[#1c1d1f] text-white",
  mint: "bg-[#eaf6ee] text-[#22864d]",
  sky: "bg-[#edf4fc] text-[#2b6cb0]",
};

const trendToneClasses = {
  positive: "bg-[#eaf6ee] text-[#1d6b52]",
  neutral: "bg-[#f3f2ed] text-[#5c5f62]",
  attention: "bg-[#fdf1e8] text-[#c25e22]",
  peach: "bg-[#fdf1e8] text-[#c25e22]",
};

export function StatCard({
  label,
  value,
  icon,
  iconTone = "emerald",
  trend,
  trendTone = "neutral",
  helper,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)] transition-colors duration-150 hover:border-[#dcd9cf]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center rounded-full shrink-0",
            iconToneClasses[iconTone]
          )}
        >
          {icon}
        </div>
        {trend && (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-medium tabular-nums",
              trendToneClasses[trendTone]
            )}
          >
            {trend}
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="text-[13px] font-normal text-[#75787c]">{label}</p>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <p className="text-[24px] font-semibold tracking-[-0.02em] text-[#1c1d1f] tabular-nums leading-8">
            {value}
          </p>
          {helper && (
            <span className="text-[12px] text-[#8a8d91] truncate">{helper}</span>
          )}
        </div>
      </div>
    </div>
  );
}

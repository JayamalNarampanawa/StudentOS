"use client";

import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterControlProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  className?: string;
}

export function FilterControl({
  label,
  value,
  onChange,
  options,
  className,
}: FilterControlProps) {
  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-9 appearance-none rounded-full border border-[#eae8e1] bg-white pl-4 pr-8 text-[13px] font-medium text-[#1c1d1f]",
          "shadow-[0_1px_3px_rgba(28,29,31,0.03)] hover:border-[#d8d5cc] focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]",
          "transition-colors duration-150 cursor-pointer"
        )}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-[#75787c]"
      />
    </div>
  );
}

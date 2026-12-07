"use client";

import React from "react";
import { cn, getInitials } from "@/lib/utils";

type AvatarSize = "sm" | "md" | "lg";

interface AvatarProps {
  name: string;
  size?: AvatarSize;
  className?: string;
}

const sizeStyles: Record<AvatarSize, string> = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-8 w-8 text-[12px]",
  lg: "h-11 w-11 text-[14px]",
};

// Muted, institutional palette tones (consistent, non-garish)
const tonePalette = [
  "bg-[#edf4f1] text-[#1b4d3e] border-[#d3e5dd]",
  "bg-[#f1f5f9] text-[#334155] border-[#dbe3ec]",
  "bg-[#fef7ec] text-[#92400e] border-[#f4dfc0]",
  "bg-[#f3f2f7] text-[#4338ca] border-[#e0def0]",
  "bg-[#f4f4f5] text-[#3f3f46] border-[#e4e4e7]",
];

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % tonePalette.length;
  }
  return Math.abs(hash) % tonePalette.length;
}

export function Avatar({ name, size = "md", className }: AvatarProps) {
  const tone = tonePalette[getToneIndex(name)];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-center justify-center rounded-full border font-medium shrink-0 select-none",
        sizeStyles[size],
        tone,
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}

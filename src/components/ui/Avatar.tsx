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
  md: "h-9 w-9 text-[12px]",
  lg: "h-12 w-12 text-[14.5px]",
};

// Warm, humanized pastel avatar tones inspired by EduRashi & Emedley
const tonePalette = [
  "bg-[#fdf1e8] text-[#c25e22] border-[#f6decb]",
  "bg-[#e7f3ee] text-[#1d6b52] border-[#cde5db]",
  "bg-[#edf4fc] text-[#2b6cb0] border-[#d2e4f8]",
  "bg-[#f3eefa] text-[#6b46c1] border-[#e2d8f5]",
  "bg-[#eaf6ee] text-[#22864d] border-[#ccead7]",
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
        "inline-flex items-center justify-center rounded-full border font-semibold shrink-0 select-none",
        sizeStyles[size],
        tone,
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}

"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "success" | "warning" | "info" | "neutral" | "danger";

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  success: "bg-[#ecfdf5] text-[#065f46] border-[#ccebd9]",
  warning: "bg-[#fffbeb] text-[#92400e] border-[#f5dfa3]",
  info: "bg-[#f0f9ff] text-[#075985] border-[#c8e6fb]",
  neutral: "bg-[#f4f4f5] text-[#52525b] border-[#e4e4e7]",
  danger: "bg-[#fef2f2] text-[#991b1b] border-[#f9cfcf]",
};

const dotClasses: Record<BadgeTone, string> = {
  success: "bg-[#10b981]",
  warning: "bg-[#d97706]",
  info: "bg-[#0284c7]",
  neutral: "bg-[#71717a]",
  danger: "bg-[#dc2626]",
};

export function getStatusTone(status: string): BadgeTone {
  switch (status.toUpperCase()) {
    case "ACTIVE":
    case "OPEN":
    case "ENROLLED":
      return "success";
    case "DRAFT":
    case "FULL":
      return "warning";
    case "GRADUATED":
    case "COMPLETED":
      return "info";
    case "DROPPED":
      return "danger";
    case "INACTIVE":
    case "ARCHIVED":
    default:
      return "neutral";
  }
}

export function formatStatusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

export function StatusBadge({
  label,
  tone,
  dot = true,
  className,
}: StatusBadgeProps) {
  const resolvedTone = tone ?? getStatusTone(label);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium leading-4 whitespace-nowrap",
        toneClasses[resolvedTone],
        className
      )}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClasses[resolvedTone])}
        />
      )}
      {formatStatusLabel(label)}
    </span>
  );
}

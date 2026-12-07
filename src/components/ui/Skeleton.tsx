"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-shimmer rounded-xl", className)}
    />
  );
}

export function StatCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)]"
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3.5 w-24 rounded-md" />
        <div className="flex items-baseline justify-between gap-2">
          <Skeleton className="h-7 w-14 rounded-lg" />
          <Skeleton className="h-3 w-20 rounded-md" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({
  rows = 6,
  columns = 5,
  withHeader = false,
}: {
  rows?: number;
  columns?: number;
  withHeader?: boolean;
}) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading table data"
      className="rounded-2xl border border-[#eae8e1] bg-white shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)] overflow-hidden"
    >
      {withHeader && (
        <div className="flex items-center justify-between border-b border-[#efede7] px-5 py-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-44 rounded-md" />
            <Skeleton className="h-3 w-64 rounded-md" />
          </div>
          <Skeleton className="h-7 w-24 rounded-full" />
        </div>
      )}
      <div className="border-b border-[#efede7] bg-[#faf9f6] px-5 py-3 flex items-center gap-6">
        {Array.from({ length: columns }).map((_, idx) => (
          <Skeleton
            key={idx}
            className={cn("h-3 rounded-md", idx === 0 ? "w-32" : "w-20 flex-1")}
          />
        ))}
      </div>
      <div className="divide-y divide-[#f2f0ea]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="px-5 py-3.5 flex items-center gap-6">
            <div className="flex items-center gap-3 min-w-[180px] flex-1">
              <Skeleton className="h-9 w-9 rounded-full shrink-0" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-3.5 w-32 rounded-md" />
                <Skeleton className="h-3 w-40 rounded-md" />
              </div>
            </div>
            {Array.from({ length: Math.max(1, columns - 1) }).map((__, cIdx) => (
              <Skeleton
                key={cIdx}
                className={cn(
                  "h-4 rounded-full hidden sm:block",
                  cIdx === columns - 2 ? "w-20" : "w-24"
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading analytics chart"
      className="rounded-2xl border border-[#eae8e1] bg-white p-5 sm:p-6 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)] h-full flex flex-col justify-between"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-4 w-48 rounded-md" />
          <Skeleton className="h-3 w-64 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-40 rounded-full" />
          <Skeleton className="h-7 w-20 rounded-full" />
        </div>
      </div>
      <div className="mt-5 rounded-xl bg-[#f7f7f3] p-4 space-y-3">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-8 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <div className="rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)] space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-20 rounded-md" />
          <Skeleton className="h-3 w-28 rounded-md" />
        </div>
        <div className="flex gap-1">
          <Skeleton className="h-7 w-7 rounded-full" />
          <Skeleton className="h-7 w-7 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: 28 }).map((_, i) => (
          <Skeleton key={i} className="h-7 w-7 rounded-full mx-auto" />
        ))}
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-[#eae8e1] bg-white p-5 space-y-5">
        <div className="flex items-center gap-3.5">
          <Skeleton className="h-12 w-12 rounded-full shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-32 rounded-md" />
            <Skeleton className="h-3 w-44 rounded-md" />
          </div>
        </div>
        <div className="space-y-3 pt-2 border-t border-[#f0eee8]">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex justify-between">
              <Skeleton className="h-3.5 w-20 rounded-md" />
              <Skeleton className="h-3.5 w-28 rounded-md" />
            </div>
          ))}
        </div>
      </div>
      <div className="lg:col-span-2 rounded-2xl border border-[#eae8e1] bg-white p-6 space-y-5">
        <div className="space-y-2 border-b border-[#f0eee8] pb-4">
          <Skeleton className="h-4 w-48 rounded-md" />
          <Skeleton className="h-3 w-72 rounded-md" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function AppShellSkeleton() {
  return (
    <div className="flex min-h-screen bg-[#f4f3ef]">
      <aside className="hidden lg:block w-[236px] shrink-0 border-r border-[#eae8e1] bg-[#faf9f6] p-4 space-y-6">
        <div className="flex items-center gap-2.5 px-1 pt-1">
          <Skeleton className="h-9 w-9 rounded-xl" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24 rounded-md" />
            <Skeleton className="h-2.5 w-16 rounded-md" />
          </div>
        </div>
        <div className="space-y-2 pt-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[72px] border-b border-[#eae8e1] bg-[#f4f3ef] px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-3 w-40 rounded-md hidden sm:block" />
          </div>
          <Skeleton className="h-10 w-64 rounded-full hidden md:block" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <Skeleton className="h-10 w-36 rounded-full hidden sm:block" />
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1320px] w-full mx-auto space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
          <TableSkeleton rows={5} columns={5} />
        </main>
      </div>
    </div>
  );
}

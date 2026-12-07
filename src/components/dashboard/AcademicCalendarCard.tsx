"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function AcademicCalendarCard() {
  const today = useMemo(() => new Date(), []);
  const [viewDate, setViewDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(viewDate);

  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; isToday: boolean; hasEvent: boolean }> = [];

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push({ day: null, isToday: false, hasEvent: false });
    }

    const eventDays = new Set([9, 14, 21, 28]);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const isToday =
        d === today.getDate() &&
        month === today.getMonth() &&
        year === today.getFullYear();
      cells.push({
        day: d,
        isToday,
        hasEvent: eventDays.has(d),
      });
    }
    return cells;
  }, [year, month, today]);

  const goPrev = () => setViewDate(new Date(year, month - 1, 1));
  const goNext = () => setViewDate(new Date(year, month + 1, 1));

  return (
    <div className="rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)]">
      <div className="flex items-center justify-between mb-3.5">
        <div>
          <h2 className="text-[15px] font-semibold text-[#1c1d1f]">Calendar</h2>
          <p className="text-[12px] text-[#75787c]">{monthLabel}</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous month"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#75787c] hover:bg-[#f2f0ea] hover:text-[#1c1d1f] cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next month"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#75787c] hover:bg-[#f2f0ea] hover:text-[#1c1d1f] cursor-pointer transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((wd) => (
          <span
            key={wd}
            className="py-1 text-[11px] font-semibold text-[#1c1d1f]"
          >
            {wd}
          </span>
        ))}

        {calendarDays.map((cell, idx) => (
          <div
            key={idx}
            className="flex flex-col items-center justify-center py-0.5"
          >
            {cell.day ? (
              <span
                className={cn(
                  "relative inline-flex h-7 w-7 items-center justify-center rounded-full text-[12px] tabular-nums transition-colors",
                  cell.isToday
                    ? "bg-[#d97736] font-semibold text-white"
                    : "text-[#5c5f62] hover:bg-[#f5f3ee]"
                )}
              >
                {cell.day}
                {cell.hasEvent && !cell.isToday && (
                  <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[#d97736]" />
                )}
              </span>
            ) : (
              <span className="h-7 w-7" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

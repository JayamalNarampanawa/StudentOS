"use client";

import React, { useState } from "react";
import { ENROLLMENT_TREND_1Y, ENROLLMENT_TREND_6M } from "@/data/seed";
import { cn } from "@/lib/utils";

export function EnrollmentTrendChart() {
  const [range, setRange] = useState<"6M" | "1Y">("6M");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const data = range === "6M" ? ENROLLMENT_TREND_6M : ENROLLMENT_TREND_1Y;

  const width = 640;
  const height = 230;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 30;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = 100;
  const ticks = [0, 25, 50, 75, 100];

  const getX = (index: number) =>
    padLeft + (data.length === 1 ? chartW / 2 : (index / (data.length - 1)) * chartW);
  const getY = (val: number) => padTop + chartH - (val / maxVal) * chartH;

  const buildSmoothPath = (values: number[]) => {
    if (values.length === 0) return "";
    const pts = values.map((v, i) => ({ x: getX(i), y: getY(v) }));
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const enrollmentPath = buildSmoothPath(data.map((d) => d.enrollments));
  const completionPath = buildSmoothPath(data.map((d) => d.completions));

  const hoveredPoint = hoveredIdx !== null ? data[hoveredIdx] : null;
  const barWidth = Math.min(26, Math.max(12, chartW / data.length / 2.2));

  return (
    <div className="rounded-2xl border border-[#eae8e1] bg-white p-5 sm:p-6 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)] flex flex-col justify-between h-full">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[15.5px] font-semibold text-[#1c1d1f]">
            Enrollment & Completion Trends
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#75787c]">
            Monthly student registrations and module completions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* EduRashi-inspired Dark Legend Pill */}
          <div className="inline-flex items-center gap-3 rounded-full bg-[#1c1d1f] px-3.5 py-1.5 text-[11.5px] font-medium text-white">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#d97736]" />
              Enrollments
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#3ea37f]" />
              Completions
            </span>
          </div>

          {/* Emedley-inspired Timeframe Toggle */}
          <div className="inline-flex items-center rounded-full border border-[#eae8e1] bg-[#faf9f6] p-0.5">
            {(["6M", "1Y"] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => {
                  setRange(period);
                  setHoveredIdx(null);
                }}
                className={cn(
                  "rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer",
                  range === period
                    ? "bg-[#3d735d] text-white shadow-2xs"
                    : "text-[#75787c] hover:text-[#1c1d1f]"
                )}
              >
                {period}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Canvas with Emedley Soft Sage Backdrop */}
      <div className="relative mt-4 rounded-xl bg-gradient-to-b from-[#eff5f1]/75 via-[#f7faf8]/40 to-transparent p-3 sm:p-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Enrollment and completion trend chart"
        >
          {/* Horizontal Dashed/Subtle Gridlines */}
          {ticks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e7eae6"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#8a8d91"
                  className="tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Subtle Background Volume Bars (Emedley style) */}
          {data.map((point, idx) => {
            const x = getX(idx);
            const barH = (point.enrollments / maxVal) * chartH * 0.55;
            const y = padTop + chartH - barH;
            return (
              <rect
                key={`bar-${point.label}`}
                x={x - barWidth / 2}
                y={y}
                width={barWidth}
                height={barH}
                rx={6}
                fill={hoveredIdx === idx ? "#dce8e1" : "#eef2ee"}
                className="transition-colors duration-150"
              />
            );
          })}

          {/* Hover Guide */}
          {hoveredIdx !== null && (
            <line
              x1={getX(hoveredIdx)}
              y1={padTop}
              x2={getX(hoveredIdx)}
              y2={padTop + chartH}
              stroke="#c7cfc9"
              strokeDasharray="3 3"
              strokeWidth={1.2}
            />
          )}

          {/* Smooth Curves (EduRashi smooth terracotta spline + emerald line) */}
          <path
            d={completionPath}
            fill="none"
            stroke="#1d6b52"
            strokeWidth={2.25}
            strokeLinecap="round"
          />
          <path
            d={enrollmentPath}
            fill="none"
            stroke="#d97736"
            strokeWidth={2.75}
            strokeLinecap="round"
          />

          {/* X-Axis Labels & Interactive Hover Targets */}
          {data.map((point, idx) => {
            const x = getX(idx);
            const yEnr = getY(point.enrollments);
            const yComp = getY(point.completions);
            const isActive = hoveredIdx === idx;
            return (
              <g key={point.label}>
                <text
                  x={x}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="11.5"
                  fill={isActive ? "#1c1d1f" : "#8a8d91"}
                  fontWeight={isActive ? 600 : 400}
                >
                  {point.label}
                </text>

                {isActive && (
                  <>
                    <circle
                      cx={x}
                      cy={yEnr}
                      r={5}
                      fill="#d97736"
                      stroke="#ffffff"
                      strokeWidth={2.5}
                    />
                    <circle
                      cx={x}
                      cy={yComp}
                      r={4.5}
                      fill="#1d6b52"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  </>
                )}

                <rect
                  x={x - chartW / data.length / 2}
                  y={padTop}
                  width={chartW / data.length}
                  height={chartH + 22}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>

        {/* Interactive Footer Readout */}
        <div className="mt-2 flex items-center justify-between rounded-xl border border-[#eae8e1] bg-white/90 px-3.5 py-2 text-[12px]">
          <span className="font-medium text-[#1c1d1f]">
            {hoveredPoint ? `${hoveredPoint.label} 2026` : "Hover any month for breakdown"}
          </span>
          <div className="flex items-center gap-4 tabular-nums">
            <span className="font-semibold text-[#c25e22]">
              {hoveredPoint ? `${hoveredPoint.enrollments} enrollments` : "Peak: Dec (81)"}
            </span>
            <span className="font-semibold text-[#1d6b52]">
              {hoveredPoint ? `${hoveredPoint.completions} completions` : "Avg: 48/mo"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

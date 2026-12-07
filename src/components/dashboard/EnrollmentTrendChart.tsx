"use client";

import React, { useState } from "react";
import { ENROLLMENT_TREND_1Y, ENROLLMENT_TREND_6M } from "@/data/seed";
import { cn } from "@/lib/utils";

export function EnrollmentTrendChart() {
  const [range, setRange] = useState<"6M" | "1Y">("6M");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const data = range === "6M" ? ENROLLMENT_TREND_6M : ENROLLMENT_TREND_1Y;

  const width = 640;
  const height = 220;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 28;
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

  return (
    <div className="rounded-xl border border-[#e6e6e0] bg-white p-5 flex flex-col justify-between">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[15px] font-medium text-[#18181b]">
            Enrollment & Completion Trends
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#71717a]">
            Monthly course registrations vs. completed modules
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 text-[12px] text-[#52525b]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#1b4d3e]" />
              Enrollments
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#b45309]" />
              Completions
            </span>
          </div>

          <div className="inline-flex rounded-lg border border-[#e6e6e0] bg-[#fafaf8] p-0.5">
            {(["6M", "1Y"] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => {
                  setRange(period);
                  setHoveredIdx(null);
                }}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer",
                  range === period
                    ? "bg-white text-[#18181b] shadow-2xs border border-[#e6e6e0]"
                    : "text-[#71717a] hover:text-[#18181b]"
                )}
              >
                {period}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative mt-4 w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Enrollment and completion trend chart"
        >
          {/* Horizontal Gridlines */}
          {ticks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#efefe9"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#71717a"
                  className="tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Hover Vertical Guide */}
          {hoveredIdx !== null && (
            <line
              x1={getX(hoveredIdx)}
              y1={padTop}
              x2={getX(hoveredIdx)}
              y2={padTop + chartH}
              stroke="#d4d4cc"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          )}

          {/* Lines */}
          <path
            d={completionPath}
            fill="none"
            stroke="#b45309"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <path
            d={enrollmentPath}
            fill="none"
            stroke="#1b4d3e"
            strokeWidth={2.25}
            strokeLinecap="round"
          />

          {/* Data Points & Hit Areas */}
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
                  fontSize="11"
                  fill={isActive ? "#18181b" : "#71717a"}
                  fontWeight={isActive ? 600 : 400}
                >
                  {point.label}
                </text>

                {isActive && (
                  <>
                    <circle
                      cx={x}
                      cy={yEnr}
                      r={4.5}
                      fill="#1b4d3e"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                    <circle
                      cx={x}
                      cy={yComp}
                      r={4}
                      fill="#b45309"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  </>
                )}

                <rect
                  x={x - chartW / data.length / 2}
                  y={padTop}
                  width={chartW / data.length}
                  height={chartH + 20}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>

        {hoveredPoint && hoveredIdx !== null && (
          <div className="mt-2 flex items-center justify-between rounded-lg border border-[#e6e6e0] bg-[#fafaf8] px-3 py-1.5 text-[12px]">
            <span className="font-medium text-[#18181b]">
              {hoveredPoint.label} 2026
            </span>
            <div className="flex items-center gap-4 tabular-nums">
              <span className="text-[#1b4d3e] font-medium">
                {hoveredPoint.enrollments} enrollments
              </span>
              <span className="text-[#b45309] font-medium">
                {hoveredPoint.completions} completions
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

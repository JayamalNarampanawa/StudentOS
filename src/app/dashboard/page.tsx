"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Users,
  BookOpen,
  ClipboardCheck,
  TrendingUp,
  ArrowRight,
  Plus,
  ArrowUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, Column } from "@/components/ui/DataTable";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  CalendarSkeleton,
  ChartSkeleton,
  Skeleton,
  StatCardSkeleton,
  TableSkeleton,
} from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api-client";
import { Student } from "@/types";

const EnrollmentTrendChart = dynamic(
  () =>
    import("@/components/dashboard/EnrollmentTrendChart").then(
      (mod) => mod.EnrollmentTrendChart
    ),
  { loading: () => <ChartSkeleton /> }
);

const AcademicCalendarCard = dynamic(
  () =>
    import("@/components/dashboard/AcademicCalendarCard").then(
      (mod) => mod.AcademicCalendarCard
    ),
  { loading: () => <CalendarSkeleton /> }
);

interface DashboardResponse {
  metrics: {
    totalStudents: number;
    activeStudents: number;
    openCourses: number;
    totalCourses: number;
    totalSeats: number;
    activeEnrollments: number;
    avgAttendance: number;
    avgGpa: string;
  };
  departmentBreakdown: Array<{
    department: string;
    count: number;
    pct: number;
  }>;
  recentStudents: Student[];
}

const DEPT_COLORS = ["#d97736", "#1d6b52", "#3b82f6", "#22864d"];

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await apiFetch<DashboardResponse>("/api/dashboard/stats", {
          signal: controller.signal,
        });
        setData(res);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, []);

  const metrics = data?.metrics ?? {
    totalStudents: 0,
    activeStudents: 0,
    openCourses: 0,
    totalCourses: 0,
    totalSeats: 0,
    activeEnrollments: 0,
    avgAttendance: 0,
    avgGpa: "0.00",
  };

  const departmentBreakdown = (data?.departmentBreakdown ?? []).map(
    (item, index) => ({
      ...item,
      color: DEPT_COLORS[index % DEPT_COLORS.length],
      highlight: index === 1,
    })
  );

  const recentStudents = data?.recentStudents ?? [];

  const columns: Column<Student>[] = [
    {
      key: "name",
      header: "Student Name",
      render: (student) => {
        const fullName = `${student.firstName} ${student.lastName}`;
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            <Avatar name={fullName} size="md" />
            <div className="min-w-0">
              <p className="font-medium text-[#1c1d1f] truncate">{fullName}</p>
              <p className="text-[12px] text-[#75787c] truncate">
                {student.email}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "code",
      header: "Student ID",
      render: (student) => (
        <span className="font-mono text-[12.5px] text-[#5c5f62] tabular-nums whitespace-nowrap">
          {student.studentCode}
        </span>
      ),
    },
    {
      key: "department",
      header: "Faculty & Cohort",
      render: (student) => (
        <div>
          <p className="text-[#1c1d1f] whitespace-nowrap">
            {student.department}
          </p>
          <p className="text-[12px] text-[#8a8d91]">{student.cohort}</p>
        </div>
      ),
    },
    {
      key: "courses",
      header: "Enrollments",
      align: "center",
      render: (student) => {
        const count = (student.enrollments ?? []).filter(
          (e) => e.status === "ENROLLED"
        ).length;
        return (
          <span className="inline-flex items-center rounded-full bg-[#f4f3ef] px-2.5 py-0.5 text-[12px] font-medium text-[#1c1d1f] tabular-nums">
            {count} {count === 1 ? "course" : "courses"}
          </span>
        );
      },
    },
    {
      key: "gpa",
      header: "GPA",
      align: "right",
      render: (student) => (
        <span className="font-semibold text-[#1c1d1f] tabular-nums">
          {student.gpa.toFixed(2)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      render: (student) => <StatusBadge label={student.status} />,
    },
  ];

  return (
    <AppShell requiredRole="ADMIN">
      {/* Emedley-inspired Warm Academic Hero Banner */}
      <section
        aria-label="Academic overview banner"
        className="relative overflow-hidden rounded-[20px] px-6 py-6 sm:px-8 sm:py-7 text-white shadow-[0_6px_20px_-6px_rgba(29,107,82,0.28)]"
        style={{
          background:
            "linear-gradient(112deg, #b88a64 0%, #839678 46%, #2f6c56 100%)",
        }}
      >
        <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <p className="text-[12.5px] font-medium text-white/85">
              Academic Year 2026–2027 · Fall Semester
            </p>
            <h1 className="mt-1.5 text-[22px] sm:text-[25px] font-semibold tracking-[-0.02em] leading-snug text-white">
              Overall Student & Course Performance Dashboard
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Link
                href="/students?action=new"
                className="inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-[#1c1d1f] shadow-2xs hover:bg-[#faf9f6] transition-colors"
              >
                <Plus className="h-3.5 w-3.5 text-[#1d6b52]" />
                Add Student
              </Link>
              <Link
                href="/courses"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-4 text-[13px] font-medium text-white hover:bg-white/25 transition-colors"
              >
                <span>Manage Courses</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="hidden md:flex items-end shrink-0 pr-2" aria-hidden="true">
            <svg
              width="196"
              height="108"
              viewBox="0 0 196 108"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="14"
                y="78"
                width="168"
                height="16"
                rx="8"
                fill="white"
                fillOpacity="0.16"
              />
              <rect
                x="34"
                y="46"
                width="22"
                height="40"
                rx="5"
                fill="white"
                fillOpacity="0.88"
              />
              <rect
                x="68"
                y="26"
                width="22"
                height="60"
                rx="5"
                fill="white"
                fillOpacity="0.96"
              />
              <rect
                x="102"
                y="38"
                width="22"
                height="48"
                rx="5"
                fill="#1D6B52"
                fillOpacity="0.85"
              />
              <rect
                x="136"
                y="16"
                width="22"
                height="70"
                rx="5"
                fill="white"
                fillOpacity="0.92"
              />
              <path
                d="M28 40C52 36 68 18 92 22C116 26 132 10 162 8"
                stroke="white"
                strokeOpacity="0.7"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray="4 4"
              />
              <circle cx="162" cy="8" r="4" fill="#FDF1E8" />
            </svg>
          </div>
        </div>
      </section>

      {/* 4 Tactile KPI Stat Cards */}
      <section aria-label="Key academic statistics">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Students"
              value={metrics.totalStudents}
              icon={<Users className="h-[18px] w-[18px]" />}
              iconTone="peach"
              trend={`${metrics.activeStudents} active`}
              trendTone="positive"
              helper="4 departments"
            />
            <StatCard
              label="Active Courses"
              value={metrics.openCourses}
              icon={<BookOpen className="h-[18px] w-[18px]" />}
              iconTone="emerald"
              trend={`${metrics.totalCourses} total`}
              trendTone="peach"
              helper={`${metrics.totalSeats} seats`}
            />
            <StatCard
              label="Active Enrollments"
              value={metrics.activeEnrollments}
              icon={<ClipboardCheck className="h-[18px] w-[18px]" />}
              iconTone="charcoal"
              trend="Live DB"
              trendTone="positive"
              helper="Current semester"
            />
            <StatCard
              label="Attendance Rate"
              value={`${metrics.avgAttendance}%`}
              icon={<TrendingUp className="h-[18px] w-[18px]" />}
              iconTone="mint"
              trend={`Avg GPA ${metrics.avgGpa}`}
              trendTone="positive"
              helper="Good standing"
            />
          </div>
        )}
      </section>

      {/* Analytics + Department Meters & Calendar Row */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <EnrollmentTrendChart />
        </div>

        <div className="lg:col-span-4 flex flex-col gap-5">
          <div className="rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)]">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[14px] font-medium text-[#75787c]">
                  Faculty Distribution
                </h2>
                {loading ? (
                  <Skeleton className="mt-2 h-7 w-28 rounded-lg" />
                ) : (
                  <div className="mt-1 flex items-center gap-2.5">
                    <span className="text-[22px] font-semibold text-[#1c1d1f] tabular-nums">
                      {metrics.totalStudents}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#eaf6ee] px-2 py-0.5 text-[11.5px] font-medium text-[#1d6b52]">
                      <ArrowUp className="h-3 w-3" />
                      {metrics.totalSeats > 0
                        ? `${Math.round(
                            (metrics.activeEnrollments / metrics.totalSeats) *
                              100
                          )}% filled`
                        : "0%"}
                    </span>
                  </div>
                )}
              </div>
              <Link
                href="/students"
                className="text-[12px] font-medium text-[#1d6b52] hover:underline"
              >
                Details
              </Link>
            </div>

            <div className="mt-4 space-y-3.5">
              {loading
                ? Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between">
                        <Skeleton className="h-3.5 w-32 rounded-md" />
                        <Skeleton className="h-3.5 w-8 rounded-md" />
                      </div>
                      <Skeleton className="h-2 w-full rounded-full" />
                    </div>
                  ))
                : departmentBreakdown.map((item) => (
                    <div key={item.department} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="font-medium text-[#1c1d1f] truncate pr-2">
                          {item.department}
                        </span>
                        <div className="flex items-center gap-2 shrink-0 tabular-nums">
                          {item.highlight && (
                            <span className="rounded-md bg-[#1c1d1f] px-1.5 py-0.5 text-[10.5px] font-semibold text-white">
                              {item.pct}%
                            </span>
                          )}
                          <span className="text-[#5c5f62] font-medium">
                            {item.count}
                          </span>
                        </div>
                      </div>
                      <div className="relative h-2 w-full rounded-full bg-[#f2f0ea]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(8, item.pct)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                        {item.highlight && (
                          <span
                            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 border-[#1d6b52] bg-white shadow-xs"
                            style={{ left: `${Math.max(8, item.pct)}%` }}
                          />
                        )}
                      </div>
                    </div>
                  ))}
            </div>
          </div>

          <AcademicCalendarCard />
        </div>
      </section>

      {/* Bottom Table */}
      <section>
        {loading ? (
          <TableSkeleton rows={6} columns={6} withHeader />
        ) : (
          <DataTable
            columns={columns}
            data={recentStudents}
            rowKey={(row) => row.id}
            onRowClick={(student) =>
              router.push(`/students?view=${student.id}`)
            }
            headerSlot={
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#efede7] px-5 py-4">
                <div>
                  <h2 className="text-[15.5px] font-semibold text-[#1c1d1f]">
                    Recent Student Records
                  </h2>
                  <p className="text-[12.5px] text-[#75787c]">
                    Click any student row to inspect profile and course
                    enrollments
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full bg-[#fdf1e8] px-3 py-1 text-[12px] font-medium text-[#c25e22]">
                    Fall Term 2026
                  </span>
                  <Link
                    href="/students"
                    className="inline-flex items-center gap-1 rounded-full border border-[#eae8e1] bg-[#faf9f6] px-3 py-1 text-[12px] font-medium text-[#1c1d1f] hover:bg-[#f2f0ea] transition-colors"
                  >
                    <span>View all</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            }
          />
        )}
      </section>
    </AppShell>
  );
}

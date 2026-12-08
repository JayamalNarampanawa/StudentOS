"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Save,
  Users,
  XCircle,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useData } from "@/context/DataContext";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { getCached, invalidateCache, setCached } from "@/lib/query-cache";
import { AttendanceRecord, AttendanceStatus, Course } from "@/types";
import { cn, formatDate } from "@/lib/utils";

interface RosterRow {
  enrollmentId: string;
  student: {
    id: string;
    studentCode: string;
    firstName: string;
    lastName: string;
    department: string;
    attendanceRate?: number;
  };
}

interface EnrollmentApiRow {
  id: string;
  student?: RosterRow["student"];
}

const STATUS_PILLS: Array<{
  value: AttendanceStatus;
  label: string;
  activeClass: string;
}> = [
  {
    value: "PRESENT",
    label: "Present",
    activeClass: "bg-[#1d6b52] text-white border-[#1d6b52]",
  },
  {
    value: "LATE",
    label: "Late",
    activeClass: "bg-[#d97736] text-white border-[#d97736]",
  },
  {
    value: "ABSENT",
    label: "Absent",
    activeClass: "bg-[#b91c1c] text-white border-[#b91c1c]",
  },
  {
    value: "EXCUSED",
    label: "Excused",
    activeClass: "bg-[#2563eb] text-white border-[#2563eb]",
  },
];

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function AttendancePage() {
  const { showToast } = useToast();
  const { refreshActivities } = useData();

  const cachedCourses =
    getCached<{ data: Course[] }>("/api/courses?limit=50")?.data ?? [];

  const [courses, setCourses] = useState<Course[]>(cachedCourses);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    cachedCourses[0]?.id ?? ""
  );
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [recentRecords, setRecentRecords] = useState<AttendanceRecord[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(cachedCourses.length === 0);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load course list on mount
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await apiFetch<{ data: Course[] }>("/api/courses?limit=50", {
          signal: controller.signal,
        });
        setCached("/api/courses?limit=50", res);
        setCourses(res.data);
        setSelectedCourseId((prev) => prev || res.data[0]?.id || "");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      } finally {
        if (!controller.signal.aborted) setLoadingCourses(false);
      }
    })();
    return () => controller.abort();
  }, []);

  const loadSessionData = useCallback(
    async (courseId: string, date: string, signal?: AbortSignal) => {
      if (!courseId) return;
      setLoadingRoster(true);
      try {
        const [enrollRes, dayAttRes, recentAttRes] = await Promise.all([
          apiFetch<{ data: EnrollmentApiRow[] }>(
            `/api/enrollments?courseId=${encodeURIComponent(courseId)}&status=ENROLLED&limit=100`,
            { signal }
          ),
          apiFetch<{ records: AttendanceRecord[] }>(
            `/api/attendance?courseId=${encodeURIComponent(courseId)}&date=${encodeURIComponent(date)}`,
            { signal }
          ),
          apiFetch<{ records: AttendanceRecord[] }>(
            `/api/attendance?courseId=${encodeURIComponent(courseId)}&limit=12`,
            { signal }
          ),
        ]);

        const rosterItems: RosterRow[] = enrollRes.data
          .filter((row) => Boolean(row.student))
          .map((row) => ({
            enrollmentId: row.id,
            student: row.student!,
          }));

        const nextStatus: Record<string, AttendanceStatus> = {};
        const nextNotes: Record<string, string> = {};
        const existingByStudent = new Map(
          dayAttRes.records.map((rec) => [rec.studentId, rec])
        );

        for (const item of rosterItems) {
          const existing = existingByStudent.get(item.student.id);
          nextStatus[item.student.id] = existing?.status ?? "PRESENT";
          nextNotes[item.student.id] = existing?.note ?? "";
        }

        setRoster(rosterItems);
        setStatusMap(nextStatus);
        setNoteMap(nextNotes);
        setRecentRecords(recentAttRes.records);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        showToast("Failed to load course attendance roster.", "error");
      } finally {
        if (!signal?.aborted) setLoadingRoster(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!selectedCourseId) return;
    const controller = new AbortController();
    loadSessionData(selectedCourseId, selectedDate, controller.signal);
    return () => controller.abort();
  }, [selectedCourseId, selectedDate, loadSessionData]);

  const counts = useMemo(() => {
    const vals = Object.values(statusMap);
    return {
      present: vals.filter((v) => v === "PRESENT").length,
      late: vals.filter((v) => v === "LATE").length,
      absent: vals.filter((v) => v === "ABSENT").length,
      excused: vals.filter((v) => v === "EXCUSED").length,
    };
  }, [statusMap]);

  const markAll = (status: AttendanceStatus) => {
    const updated: Record<string, AttendanceStatus> = {};
    for (const row of roster) {
      updated[row.student.id] = status;
    }
    setStatusMap(updated);
  };

  const handleSave = async () => {
    if (!selectedCourseId || roster.length === 0) return;
    setSaving(true);
    try {
      const payload = {
        courseId: selectedCourseId,
        date: selectedDate,
        records: roster.map((row) => ({
          studentId: row.student.id,
          status: statusMap[row.student.id] ?? "PRESENT",
          note: noteMap[row.student.id]?.trim() || null,
        })),
      };

      await apiFetch("/api/attendance", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      invalidateCache("/api/students", "/api/dashboard/stats", "/api/attendance");
      showToast(
        "Attendance saved and student attendance rates recalculated.",
        "success"
      );
      await loadSessionData(selectedCourseId, selectedDate);
      refreshActivities();
    } catch (err) {
      showToast(
        err instanceof ApiClientError
          ? err.message
          : "Failed to save attendance records.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const activeCourse = courses.find((c) => c.id === selectedCourseId);

  return (
    <AppShell requiredRole="ADMIN">
      <PageHeader
        title="Attendance & Roll Call"
        meta={activeCourse ? `${activeCourse.code} · ${roster.length} enrolled` : undefined}
        description="Record daily session attendance by course. Saving automatically updates each student's cumulative attendance rate."
        actions={
          <Button
            variant="primary"
            pill
            icon={<Save className="h-4 w-4" />}
            disabled={saving || roster.length === 0}
            onClick={handleSave}
          >
            {saving ? "Saving Roll Call..." : "Save Attendance"}
          </Button>
        }
      />

      {loadingCourses ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Session Roster"
            value={roster.length}
            icon={<Users className="h-[18px] w-[18px]" />}
            iconTone="charcoal"
            trend={activeCourse?.code ?? "Select course"}
            trendTone="neutral"
          />
          <StatCard
            label="Marked Present"
            value={counts.present}
            icon={<CheckCircle2 className="h-[18px] w-[18px]" />}
            iconTone="emerald"
            trend={
              roster.length > 0
                ? `${Math.round((counts.present / roster.length) * 100)}% of roster`
                : "0%"
            }
            trendTone="positive"
          />
          <StatCard
            label="Late Arrivals"
            value={counts.late}
            icon={<Clock className="h-[18px] w-[18px]" />}
            iconTone="peach"
            trend="0.5x session weight"
            trendTone="peach"
          />
          <StatCard
            label="Absent / Excused"
            value={`${counts.absent} / ${counts.excused}`}
            icon={<XCircle className="h-[18px] w-[18px]" />}
            iconTone="charcoal"
            trend={formatDate(selectedDate)}
            trendTone="neutral"
          />
        </div>
      )}

      {/* Session Controls */}
      <section className="rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_1px_3px_rgba(28,29,31,0.03)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:w-[540px]">
            <div className="space-y-1.5">
              <label
                htmlFor="attendance-course"
                className="block text-[12.5px] font-medium text-[#1c1d1f]"
              >
                Course Section
              </label>
              <select
                id="attendance-course"
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#e6e3da] bg-[#fcfcfa] px-3.5 text-[13.5px] text-[#1c1d1f] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code} — {course.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="attendance-date"
                className="block text-[12.5px] font-medium text-[#1c1d1f]"
              >
                Session Date
              </label>
              <input
                id="attendance-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#e6e3da] bg-[#fcfcfa] px-3.5 text-[13.5px] text-[#1c1d1f] tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-medium text-[#75787c] mr-1">
              Quick fill:
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => markAll("PRESENT")}
              disabled={roster.length === 0}
            >
              All Present
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => markAll("EXCUSED")}
              disabled={roster.length === 0}
            >
              All Excused
            </Button>
          </div>
        </div>
      </section>

      {/* Roster Table */}
      {loadingRoster ? (
        <TableSkeleton rows={5} columns={4} withHeader />
      ) : roster.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck2 className="h-5 w-5" />}
          title="No enrolled students in this section"
          description="Enroll students in this course first, then return here to mark session attendance."
        />
      ) : (
        <section className="rounded-2xl border border-[#eae8e1] bg-white shadow-[0_1px_3px_rgba(28,29,31,0.03)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#efede7] px-5 py-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1c1d1f]">
                Session Roll Call · {activeCourse?.code}
              </h2>
              <p className="text-[12.5px] text-[#75787c]">
                {activeCourse?.schedule} · {activeCourse?.instructor}
              </p>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#eaf6ee] px-3 py-1 text-[12px] font-medium text-[#1d6b52]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Auto-syncs student rates
            </span>
          </div>

          <div className="divide-y divide-[#f0eee8]">
            {roster.map((row) => {
              const fullName = `${row.student.firstName} ${row.student.lastName}`;
              const currentStatus = statusMap[row.student.id] ?? "PRESENT";
              return (
                <div
                  key={row.student.id}
                  className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between hover:bg-[#faf9f6]/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-[230px]">
                    <Avatar name={fullName} size="md" />
                    <div className="min-w-0">
                      <p className="font-medium text-[13.5px] text-[#1c1d1f] truncate">
                        {fullName}
                      </p>
                      <p className="text-[12px] text-[#75787c] font-mono tabular-nums">
                        {row.student.studentCode} · {row.student.department}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {STATUS_PILLS.map((pill) => {
                      const active = currentStatus === pill.value;
                      return (
                        <button
                          key={pill.value}
                          type="button"
                          onClick={() =>
                            setStatusMap((prev) => ({
                              ...prev,
                              [row.student.id]: pill.value,
                            }))
                          }
                          className={cn(
                            "rounded-full border px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer",
                            active
                              ? pill.activeClass
                              : "border-[#e6e3da] bg-white text-[#5c5f62] hover:bg-[#f2f0ea]"
                          )}
                        >
                          {pill.label}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={noteMap[row.student.id] ?? ""}
                    onChange={(e) =>
                      setNoteMap((prev) => ({
                        ...prev,
                        [row.student.id]: e.target.value,
                      }))
                    }
                    placeholder="Optional remark..."
                    maxLength={240}
                    className="h-9 w-full md:w-56 rounded-xl border border-[#e6e3da] bg-[#fcfcfa] px-3 text-[12.5px] text-[#1c1d1f] placeholder:text-[#9ca0a5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]"
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Course Logs */}
      {recentRecords.length > 0 && (
        <section className="rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_1px_3px_rgba(28,29,31,0.03)]">
          <h3 className="text-[14.5px] font-semibold text-[#1c1d1f]">
            Recent Recorded Logs ({activeCourse?.code})
          </h3>
          <div className="mt-3 divide-y divide-[#f0eee8]">
            {recentRecords.slice(0, 8).map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12.5px]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[#75787c] tabular-nums">
                    {formatDate(rec.date)}
                  </span>
                  <span className="font-medium text-[#1c1d1f]">
                    {rec.student
                      ? `${rec.student.firstName} ${rec.student.lastName}`
                      : rec.studentId}
                  </span>
                  {rec.note && (
                    <span className="text-[#75787c]">· {rec.note}</span>
                  )}
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    rec.status === "PRESENT" && "bg-[#eaf6ee] text-[#1d6b52]",
                    rec.status === "LATE" && "bg-[#fdf1e8] text-[#c25e22]",
                    rec.status === "ABSENT" && "bg-[#fdeceb] text-[#b91c1c]",
                    rec.status === "EXCUSED" && "bg-[#e9f2fc] text-[#2563eb]"
                  )}
                >
                  {rec.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

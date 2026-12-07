"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Award,
  Clock,
  UserCircle,
  Search,
  Calendar,
  User,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SearchInput } from "@/components/ui/SearchInput";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api-client";
import { getCached, setCached } from "@/lib/query-cache";
import { Course, Enrollment, Student } from "@/types";
import { cn, formatDate } from "@/lib/utils";

interface StudentCourseRow {
  enrollment: Enrollment;
  course: Course;
}

export default function StudentCoursesPage() {
  const cachedProfile = getCached<{ data: Student }>("/api/student/me")?.data ?? null;
  const cachedCourses =
    getCached<{ data: StudentCourseRow[] }>("/api/student/courses")?.data ?? [];
  const cachedCatalog =
    getCached<{ data: Course[] }>("/api/courses?limit=50")?.data ?? [];

  const [student, setStudent] = useState<Student | null>(cachedProfile);
  const [rows, setRows] = useState<StudentCourseRow[]>(cachedCourses);
  const [catalog, setCatalog] = useState<Course[]>(cachedCatalog);
  const [loading, setLoading] = useState(
    cachedProfile === null && cachedCourses.length === 0
  );
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"enrolled" | "catalog">("enrolled");
  const [selectedCourse, setSelectedCourse] = useState<{
    course: Course;
    enrollment?: Enrollment;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const [profileRes, coursesRes, catalogRes] = await Promise.all([
          apiFetch<{ data: Student }>("/api/student/me", {
            signal: controller.signal,
          }),
          apiFetch<{ data: StudentCourseRow[] }>("/api/student/courses", {
            signal: controller.signal,
          }),
          apiFetch<{ data: Course[] }>("/api/courses?limit=50", {
            signal: controller.signal,
          }),
        ]);
        setCached("/api/student/me", profileRes);
        setCached("/api/student/courses", coursesRes);
        setCached("/api/courses?limit=50", catalogRes);
        setStudent(profileRes.data);
        setRows(coursesRes.data);
        setCatalog(catalogRes.data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, []);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      ({ course }) =>
        course.code.toLowerCase().includes(q) ||
        course.title.toLowerCase().includes(q) ||
        course.instructor.toLowerCase().includes(q)
    );
  }, [rows, query]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        c.instructor.toLowerCase().includes(q)
    );
  }, [catalog, query]);

  const enrolledCourseIds = useMemo(
    () =>
      new Set(
        rows
          .filter((r) => r.enrollment.status !== "DROPPED")
          .map((r) => r.course.id)
      ),
    [rows]
  );

  const totalCredits = useMemo(
    () =>
      rows
        .filter((r) => r.enrollment.status !== "DROPPED")
        .reduce((acc, r) => acc + r.course.credits, 0),
    [rows]
  );

  const enrolledColumns: Column<StudentCourseRow>[] = [
    {
      key: "course",
      header: "Course",
      render: ({ course }) => (
        <div className="min-w-[220px]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[#eae8e1] bg-[#faf9f6] px-2.5 py-0.5 font-mono text-[11.5px] font-medium text-[#1d6b52] tabular-nums">
              {course.code}
            </span>
            <span className="font-medium text-[#1c1d1f]">{course.title}</span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#75787c]">
            {course.department}
          </p>
        </div>
      ),
    },
    {
      key: "instructor",
      header: "Instructor",
      render: ({ course }) => (
        <span className="text-[#1c1d1f] whitespace-nowrap">
          {course.instructor}
        </span>
      ),
    },
    {
      key: "schedule",
      header: "Schedule",
      render: ({ course }) => (
        <span className="text-[12.5px] text-[#5c5f62] whitespace-nowrap tabular-nums">
          {course.schedule}
        </span>
      ),
    },
    {
      key: "credits",
      header: "Credits",
      align: "center",
      render: ({ course }) => (
        <span className="tabular-nums font-medium text-[#1c1d1f]">
          {course.credits}
        </span>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: ({ enrollment }) => (
        <div className="w-28 space-y-1">
          <div className="flex items-center justify-between text-[12px] tabular-nums">
            <span className="text-[#5c5f62]">{enrollment.progress}%</span>
            {enrollment.grade && (
              <span className="font-medium text-[#1c1d1f]">
                {enrollment.grade}
              </span>
            )}
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#f2f0ea] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1d6b52]"
              style={{ width: `${enrollment.progress}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      render: ({ enrollment }) => <StatusBadge label={enrollment.status} />,
    },
  ];

  const catalogColumns: Column<Course>[] = [
    {
      key: "course",
      header: "Course",
      render: (course) => (
        <div className="min-w-[220px]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[#eae8e1] bg-[#faf9f6] px-2.5 py-0.5 font-mono text-[11.5px] font-medium text-[#1d6b52] tabular-nums">
              {course.code}
            </span>
            <span className="font-medium text-[#1c1d1f]">{course.title}</span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#75787c]">
            {course.department} · {course.semester}
          </p>
        </div>
      ),
    },
    {
      key: "instructor",
      header: "Instructor",
      render: (course) => (
        <span className="text-[#1c1d1f] whitespace-nowrap">
          {course.instructor}
        </span>
      ),
    },
    {
      key: "schedule",
      header: "Schedule",
      render: (course) => (
        <span className="text-[12.5px] text-[#5c5f62] whitespace-nowrap tabular-nums">
          {course.schedule}
        </span>
      ),
    },
    {
      key: "seats",
      header: "Seats",
      align: "center",
      render: (course) => (
        <span className="text-[12.5px] text-[#5c5f62] tabular-nums">
          {course.enrolledCount ?? 0} / {course.capacity}
        </span>
      ),
    },
    {
      key: "status",
      header: "Availability",
      align: "right",
      render: (course) =>
        enrolledCourseIds.has(course.id) ? (
          <StatusBadge label="ENROLLED" />
        ) : (
          <StatusBadge label={course.status} />
        ),
    },
  ];

  return (
    <AppShell requiredRole="STUDENT">
      <PageHeader
        title={`Welcome back, ${student?.firstName ?? "Student"}`}
        meta={student?.studentCode}
        description="Review your current semester courses, schedules, and open institutional catalog."
        actions={
          <Link href="/student/profile">
            <Button variant="secondary" pill icon={<UserCircle className="h-4 w-4" />}>
              Edit Profile
            </Button>
          </Link>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Enrolled Courses"
            value={rows.length}
            icon={<BookOpen className="h-[18px] w-[18px]" />}
            iconTone="peach"
            trend="Fall 2026"
            trendTone="peach"
            helper={student?.department}
          />
          <StatCard
            label="Total Credits"
            value={totalCredits}
            icon={<Clock className="h-[18px] w-[18px]" />}
            iconTone="charcoal"
            trend="Full-time load"
            trendTone="neutral"
            helper={student?.cohort}
          />
          <StatCard
            label="Cumulative GPA"
            value={student ? student.gpa.toFixed(2) : "—"}
            icon={<Award className="h-[18px] w-[18px]" />}
            iconTone="emerald"
            trend={`${student?.attendanceRate ?? 0}% attendance`}
            trendTone="positive"
            helper="Good standing"
          />
        </div>
      )}

      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-full border border-[#eae8e1] bg-white p-1 w-fit">
            <button
              type="button"
              onClick={() => setTab("enrolled")}
              className={cn(
                "rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
                tab === "enrolled"
                  ? "bg-[#1d6b52] text-white"
                  : "text-[#5c5f62] hover:text-[#1c1d1f]"
              )}
            >
              My Enrolled Courses ({rows.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("catalog")}
              className={cn(
                "rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
                tab === "catalog"
                  ? "bg-[#1d6b52] text-white"
                  : "text-[#5c5f62] hover:text-[#1c1d1f]"
              )}
            >
              Course Catalog ({catalog.length})
            </button>
          </div>

          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={
              tab === "enrolled"
                ? "Filter your courses..."
                : "Search course catalog..."
            }
            className="w-full sm:w-64"
          />
        </div>

        {loading ? (
          <TableSkeleton rows={4} columns={5} />
        ) : tab === "enrolled" ? (
          <DataTable
            columns={enrolledColumns}
            data={filteredRows}
            rowKey={(row) => row.enrollment.id}
            onRowClick={(row) => setSelectedCourse(row)}
            emptyState={
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="No matching courses"
                description={
                  query
                    ? "No enrolled courses match your search query."
                    : "You are not currently enrolled in any courses."
                }
                action={
                  query ? (
                    <Button variant="secondary" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        ) : (
          <DataTable
            columns={catalogColumns}
            data={filteredCatalog}
            rowKey={(c) => c.id}
            onRowClick={(course) =>
              setSelectedCourse({
                course,
                enrollment: rows.find((r) => r.course.id === course.id)
                  ?.enrollment,
              })
            }
            emptyState={
              <EmptyState
                icon={<BookOpen className="h-5 w-5" />}
                title="No courses available"
                description="No open courses match your search query."
              />
            }
          />
        )}
      </section>

      {/* Slide-Over Course Syllabus & Progress Drawer */}
      <Modal
        open={Boolean(selectedCourse)}
        onClose={() => setSelectedCourse(null)}
        variant="drawer"
        title={
          selectedCourse
            ? `${selectedCourse.course.code} · ${selectedCourse.course.title}`
            : ""
        }
        description={
          selectedCourse
            ? `${selectedCourse.course.department} · ${selectedCourse.course.semester}`
            : undefined
        }
        footer={
          <Button variant="primary" onClick={() => setSelectedCourse(null)}>
            Close
          </Button>
        }
      >
        {selectedCourse && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge
                  label={
                    selectedCourse.enrollment
                      ? selectedCourse.enrollment.status
                      : selectedCourse.course.status
                  }
                />
                <span className="text-[12.5px] font-medium text-[#1c1d1f] tabular-nums">
                  {selectedCourse.course.credits} credits
                </span>
              </div>
              <p className="text-[13.5px] text-[#5c5f62] leading-6">
                {selectedCourse.course.description}
              </p>
            </div>

            <dl className="divide-y divide-[#f0eee8] rounded-2xl border border-[#eae8e1] bg-white text-[13px]">
              <div className="flex items-center gap-3 px-4 py-3">
                <User className="h-4 w-4 text-[#75787c] shrink-0" />
                <dt className="w-24 text-[#75787c]">Instructor</dt>
                <dd className="font-medium text-[#1c1d1f]">
                  {selectedCourse.course.instructor}
                </dd>
              </div>
              <div className="flex items-center gap-3 px-4 py-3">
                <Clock className="h-4 w-4 text-[#75787c] shrink-0" />
                <dt className="w-24 text-[#75787c]">Schedule</dt>
                <dd className="text-[#1c1d1f] tabular-nums">
                  {selectedCourse.course.schedule}
                </dd>
              </div>
              {selectedCourse.enrollment && (
                <div className="flex items-center gap-3 px-4 py-3">
                  <Calendar className="h-4 w-4 text-[#75787c] shrink-0" />
                  <dt className="w-24 text-[#75787c]">Enrolled</dt>
                  <dd className="text-[#1c1d1f] tabular-nums">
                    {formatDate(selectedCourse.enrollment.enrolledAt)}
                  </dd>
                </div>
              )}
            </dl>

            {selectedCourse.enrollment && (
              <div className="rounded-2xl border border-[#eae8e1] bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[#1c1d1f]">
                    Course Progress
                  </span>
                  <span className="font-semibold text-[#1d6b52] tabular-nums">
                    {selectedCourse.enrollment.progress}%
                    {selectedCourse.enrollment.grade
                      ? ` · Grade ${selectedCourse.enrollment.grade}`
                      : ""}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#f2f0ea] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1d6b52]"
                    style={{ width: `${selectedCourse.enrollment.progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AppShell>
  );
}

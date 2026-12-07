"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Award, Clock, UserCircle, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SearchInput } from "@/components/ui/SearchInput";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { apiFetch } from "@/lib/api-client";
import { Course, Enrollment, Student } from "@/types";

interface StudentCourseRow {
  enrollment: Enrollment;
  course: Course;
}

export default function StudentCoursesPage() {
  const [student, setStudent] = useState<Student | null>(null);
  const [rows, setRows] = useState<StudentCourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [profileRes, coursesRes] = await Promise.all([
          apiFetch<{ data: Student }>("/api/student/me"),
          apiFetch<{ data: StudentCourseRow[] }>("/api/student/courses"),
        ]);
        if (active) {
          setStudent(profileRes.data);
          setRows(coursesRes.data);
        }
      } catch {
        // Handled by empty state
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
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

  const totalCredits = useMemo(
    () =>
      rows
        .filter((r) => r.enrollment.status !== "DROPPED")
        .reduce((acc, r) => acc + r.course.credits, 0),
    [rows]
  );

  const columns: Column<StudentCourseRow>[] = [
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

  return (
    <AppShell requiredRole="STUDENT">
      <PageHeader
        title={`Welcome back, ${student?.firstName ?? "Student"}`}
        meta={student?.studentCode}
        description="Review your current semester courses, schedules, and academic standing."
        actions={
          <Link href="/student/profile">
            <Button variant="secondary" pill icon={<UserCircle className="h-4 w-4" />}>
              Edit Profile
            </Button>
          </Link>
        }
      />

      {/* Student Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Enrolled Courses"
          value={loading ? "—" : rows.length}
          icon={<BookOpen className="h-[18px] w-[18px]" />}
          iconTone="peach"
          trend="Fall 2026"
          trendTone="peach"
          helper={student?.department}
        />
        <StatCard
          label="Total Credits"
          value={loading ? "—" : totalCredits}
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

      {/* Courses List */}
      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-medium text-[#1c1d1f]">
              My Enrolled Courses
            </h2>
            <p className="text-[12.5px] text-[#75787c]">
              Active courses assigned to your academic record
            </p>
          </div>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Filter your courses..."
            className="w-full sm:w-64"
          />
        </div>

        <DataTable
          columns={columns}
          data={filteredRows}
          rowKey={(row) => row.enrollment.id}
          emptyState={
            loading ? (
              <div className="py-14 text-center text-[13.5px] text-[#75787c]">
                Loading your courses...
              </div>
            ) : (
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
            )
          }
        />
      </section>
    </AppShell>
  );
}

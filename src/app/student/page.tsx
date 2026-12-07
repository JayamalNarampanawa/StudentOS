"use client";

import React, { useMemo, useState } from "react";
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
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Course, Enrollment } from "@/types";

interface StudentCourseRow {
  enrollment: Enrollment;
  course: Course;
}

export default function StudentCoursesPage() {
  const { user } = useAuth();
  const { students, courses, getStudentEnrollments } = useData();
  const [query, setQuery] = useState("");

  const currentStudent = useMemo(
    () =>
      students.find(
        (s) => s.id === user?.studentId || s.email === user?.email
      ) ?? students[0],
    [students, user]
  );

  const courseRows = useMemo<StudentCourseRow[]>(() => {
    if (!currentStudent) return [];
    const enrolled = getStudentEnrollments(currentStudent.id);
    const items = enrolled
      .map((enrollment) => {
        const course = courses.find((c) => c.id === enrollment.courseId);
        return course ? { enrollment, course } : null;
      })
      .filter((x): x is StudentCourseRow => x !== null);

    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      ({ course }) =>
        course.code.toLowerCase().includes(q) ||
        course.title.toLowerCase().includes(q) ||
        course.instructor.toLowerCase().includes(q)
    );
  }, [currentStudent, getStudentEnrollments, courses, query]);

  const totalCredits = useMemo(
    () =>
      courseRows
        .filter((r) => r.enrollment.status !== "DROPPED")
        .reduce((acc, r) => acc + r.course.credits, 0),
    [courseRows]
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
          <p className="mt-0.5 text-[12px] text-[#71717a]">{course.department}</p>
        </div>
      ),
    },
    {
      key: "instructor",
      header: "Instructor",
      render: ({ course }) => (
        <span className="text-[#18181b] whitespace-nowrap">
          {course.instructor}
        </span>
      ),
    },
    {
      key: "schedule",
      header: "Schedule",
      render: ({ course }) => (
        <span className="text-[12.5px] text-[#52525b] whitespace-nowrap tabular-nums">
          {course.schedule}
        </span>
      ),
    },
    {
      key: "credits",
      header: "Credits",
      align: "center",
      render: ({ course }) => (
        <span className="tabular-nums font-medium text-[#18181b]">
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
            <span className="text-[#52525b]">{enrollment.progress}%</span>
            {enrollment.grade && (
              <span className="font-medium text-[#18181b]">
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
        title={`Welcome back, ${currentStudent?.firstName ?? "Student"}`}
        meta={currentStudent?.studentCode}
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
          value={courseRows.length}
          icon={<BookOpen className="h-[18px] w-[18px]" />}
          iconTone="peach"
          trend="Fall 2026"
          trendTone="peach"
          helper={currentStudent?.department}
        />
        <StatCard
          label="Total Credits"
          value={totalCredits}
          icon={<Clock className="h-[18px] w-[18px]" />}
          iconTone="charcoal"
          trend="Full-time load"
          trendTone="neutral"
          helper={currentStudent?.cohort}
        />
        <StatCard
          label="Cumulative GPA"
          value={currentStudent ? currentStudent.gpa.toFixed(2) : "—"}
          icon={<Award className="h-[18px] w-[18px]" />}
          iconTone="emerald"
          trend={`${currentStudent?.attendanceRate ?? 0}% attendance`}
          trendTone="positive"
          helper="Good standing"
        />
      </div>

      {/* Courses List */}
      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-medium text-[#18181b]">
              My Enrolled Courses
            </h2>
            <p className="text-[12.5px] text-[#71717a]">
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
          data={courseRows}
          rowKey={(row) => row.enrollment.id}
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
      </section>
    </AppShell>
  );
}

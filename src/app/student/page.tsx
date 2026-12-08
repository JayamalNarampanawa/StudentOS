"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Award,
  Clock,
  UserCircle,
  Search,
  Calendar,
  User,
  Megaphone,
  Pin,
  FileText,
  Printer,
  Download,
  PlusCircle,
  MinusCircle,
  CalendarDays,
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
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useData } from "@/context/DataContext";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { getCached, invalidateCache, setCached } from "@/lib/query-cache";
import { parseCourseSchedule, WEEKDAYS, Weekday } from "@/lib/schedule";
import { Announcement, Course, Enrollment, Student } from "@/types";
import { cn, exportToCsv, formatDate } from "@/lib/utils";

interface StudentCourseRow {
  enrollment: Enrollment;
  course: Course;
}

export default function StudentCoursesPage() {
  const { showToast } = useToast();
  const { refreshActivities } = useData();

  const cachedProfile =
    getCached<{ data: Student }>("/api/student/me")?.data ?? null;
  const cachedCourses =
    getCached<{ data: StudentCourseRow[] }>("/api/student/courses")?.data ?? [];
  const cachedCatalog =
    getCached<{ data: Course[] }>("/api/courses?limit=50")?.data ?? [];
  const cachedNotices =
    getCached<{ announcements: Announcement[] }>("/api/announcements?limit=6")
      ?.announcements ?? [];

  const [student, setStudent] = useState<Student | null>(cachedProfile);
  const [rows, setRows] = useState<StudentCourseRow[]>(cachedCourses);
  const [catalog, setCatalog] = useState<Course[]>(cachedCatalog);
  const [notices, setNotices] = useState<Announcement[]>(cachedNotices);
  const [loading, setLoading] = useState(
    cachedProfile === null && cachedCourses.length === 0
  );
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"enrolled" | "catalog" | "timetable">(
    "enrolled"
  );
  const [selectedCourse, setSelectedCourse] = useState<{
    course: Course;
    enrollment?: Enrollment;
  } | null>(null);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<StudentCourseRow | null>(null);
  const [dropping, setDropping] = useState(false);

  const loadPortalData = useCallback(async (signal?: AbortSignal) => {
    try {
      const [profileRes, coursesRes, catalogRes, noticesRes] =
        await Promise.all([
          apiFetch<{ data: Student }>("/api/student/me", { signal }),
          apiFetch<{ data: StudentCourseRow[] }>("/api/student/courses", {
            signal,
          }),
          apiFetch<{ data: Course[] }>("/api/courses?limit=50", { signal }),
          apiFetch<{ announcements: Announcement[] }>(
            "/api/announcements?limit=6",
            { signal }
          ).catch(() => ({ announcements: [] })),
        ]);
      setCached("/api/student/me", profileRes);
      setCached("/api/student/courses", coursesRes);
      setCached("/api/courses?limit=50", catalogRes);
      setCached("/api/announcements?limit=6", noticesRes);
      setStudent(profileRes.data);
      setRows(coursesRes.data);
      setCatalog(catalogRes.data);
      setNotices(noticesRes.announcements);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadPortalData(controller.signal);
    return () => controller.abort();
  }, [loadPortalData]);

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

  const activeRows = useMemo(
    () => rows.filter((r) => r.enrollment.status === "ENROLLED"),
    [rows]
  );

  const totalCredits = useMemo(
    () =>
      rows
        .filter((r) => r.enrollment.status !== "DROPPED")
        .reduce((acc, r) => acc + r.course.credits, 0),
    [rows]
  );

  const timetableByDay = useMemo(() => {
    const map: Record<
      Weekday,
      Array<{ course: Course; time: string; startMinutes: number }>
    > = {
      Mon: [],
      Tue: [],
      Wed: [],
      Thu: [],
      Fri: [],
    };
    for (const item of activeRows) {
      const slots = parseCourseSchedule(item.course.schedule);
      for (const slot of slots) {
        map[slot.day].push({
          course: item.course,
          time: slot.time,
          startMinutes: slot.startMinutes,
        });
      }
    }
    for (const day of WEEKDAYS) {
      map[day].sort((a, b) => a.startMinutes - b.startMinutes);
    }
    return map;
  }, [activeRows]);

  const handleSelfEnroll = async (course: Course) => {
    setEnrollingId(course.id);
    try {
      await apiFetch("/api/student/enroll", {
        method: "POST",
        body: JSON.stringify({ courseId: course.id }),
      });
      invalidateCache("/api/student", "/api/courses", "/api/dashboard");
      showToast(`Enrolled in ${course.code} — ${course.title}.`, "success");
      await loadPortalData();
      refreshActivities();
    } catch (err) {
      showToast(
        err instanceof ApiClientError
          ? err.message
          : "Unable to enroll in this course.",
        "error"
      );
    } finally {
      setEnrollingId(null);
    }
  };

  const handleConfirmDrop = async () => {
    if (!dropTarget) return;
    setDropping(true);
    try {
      await apiFetch(`/api/student/enroll/${dropTarget.enrollment.id}`, {
        method: "DELETE",
      });
      invalidateCache("/api/student", "/api/courses", "/api/dashboard");
      showToast(`Dropped ${dropTarget.course.code}.`, "success");
      setDropTarget(null);
      setSelectedCourse(null);
      await loadPortalData();
      refreshActivities();
    } catch (err) {
      showToast(
        err instanceof ApiClientError
          ? err.message
          : "Unable to drop this course.",
        "error"
      );
    } finally {
      setDropping(false);
    }
  };

  const handleExportTranscriptCsv = () => {
    const exportRows = rows
      .filter((r) => r.enrollment.status !== "DROPPED")
      .map((r) => ({
        StudentID: student?.studentCode ?? "",
        StudentName: student ? `${student.firstName} ${student.lastName}` : "",
        CourseCode: r.course.code,
        CourseTitle: r.course.title,
        Semester: r.course.semester,
        Credits: r.course.credits,
        Status: r.enrollment.status,
        Progress: `${r.enrollment.progress}%`,
        Grade: r.enrollment.grade ?? "In Progress",
      }));
    exportToCsv(
      `${student?.studentCode ?? "student"}-transcript.csv`,
      exportRows
    );
  };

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
      key: "action",
      header: "Registration",
      align: "right",
      render: (course) => {
        const isEnrolled = enrolledCourseIds.has(course.id);
        const seatsAvailable = (course.enrolledCount ?? 0) < course.capacity;
        if (isEnrolled) {
          return <StatusBadge label="ENROLLED" />;
        }
        if (course.status === "OPEN" && seatsAvailable) {
          return (
            <Button
              type="button"
              size="sm"
              variant="primary"
              pill
              disabled={enrollingId === course.id}
              icon={<PlusCircle className="h-3.5 w-3.5" />}
              onClick={(e) => {
                e.stopPropagation();
                handleSelfEnroll(course);
              }}
            >
              {enrollingId === course.id ? "Enrolling..." : "Enroll"}
            </Button>
          );
        }
        return <StatusBadge label={course.status} />;
      },
    },
  ];

  return (
    <AppShell requiredRole="STUDENT">
      <PageHeader
        title={`Welcome back, ${student?.firstName ?? "Student"}`}
        meta={student?.studentCode}
        description="Manage course registrations, inspect your weekly timetable, download your transcript, and follow campus notices."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              pill
              icon={<FileText className="h-4 w-4" />}
              onClick={() => setTranscriptOpen(true)}
            >
              Academic Transcript
            </Button>
            <Link href="/student/profile">
              <Button
                variant="secondary"
                pill
                icon={<UserCircle className="h-4 w-4" />}
              >
                Edit Profile
              </Button>
            </Link>
          </div>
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

      {/* Campus & Department Notices Feed */}
      {notices.length > 0 && (
        <section className="rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_1px_3px_rgba(28,29,31,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fdf1e8] text-[#c25e22]">
                <Megaphone className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[14.5px] font-semibold text-[#1c1d1f]">
                  Campus & Department Notices
                </h2>
                <p className="text-[12px] text-[#75787c]">
                  Targeted announcements for {student?.department ?? "all students"}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#f4f3ef] px-2.5 py-0.5 text-[11.5px] font-medium text-[#5c5f62]">
              {notices.length} active
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {notices.slice(0, 3).map((notice) => (
              <div
                key={notice.id}
                className={cn(
                  "rounded-xl border p-3.5 transition-colors",
                  notice.pinned
                    ? "border-[#d97736]/35 bg-[#fffcf8]"
                    : "border-[#efede7] bg-[#faf9f6]"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white border border-[#eae8e1] px-2 py-0.5 text-[10.5px] font-semibold text-[#1d6b52]">
                    {notice.category}
                  </span>
                  {notice.pinned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#c25e22]">
                      <Pin className="h-3 w-3" />
                      Pinned
                    </span>
                  )}
                </div>
                <h3 className="mt-2 text-[13.5px] font-semibold text-[#1c1d1f] line-clamp-1">
                  {notice.title}
                </h3>
                <p className="mt-1 text-[12px] text-[#5c5f62] line-clamp-2 leading-relaxed">
                  {notice.content}
                </p>
                <p className="mt-2 text-[11px] text-[#8a8d91] tabular-nums">
                  {formatDate(notice.createdAt)} ·{" "}
                  {notice.targetDepartment === "ALL"
                    ? "Campus-wide"
                    : notice.targetDepartment}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap rounded-full border border-[#eae8e1] bg-white p-1 w-fit">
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
            <button
              type="button"
              onClick={() => setTab("timetable")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
                tab === "timetable"
                  ? "bg-[#1d6b52] text-white"
                  : "text-[#5c5f62] hover:text-[#1c1d1f]"
              )}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Weekly Timetable
            </button>
          </div>

          {tab !== "timetable" && (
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
          )}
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
                    : "You are not currently enrolled in any courses. Browse the Course Catalog tab to enroll."
                }
                action={
                  query ? (
                    <Button variant="secondary" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      pill
                      onClick={() => setTab("catalog")}
                    >
                      Browse Catalog
                    </Button>
                  )
                }
              />
            }
          />
        ) : tab === "catalog" ? (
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
        ) : (
          /* Weekly Timetable Grid */
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {WEEKDAYS.map((day) => {
              const slots = timetableByDay[day];
              return (
                <div
                  key={day}
                  className="rounded-2xl border border-[#eae8e1] bg-white p-4 shadow-[0_1px_3px_rgba(28,29,31,0.03)]"
                >
                  <div className="flex items-center justify-between border-b border-[#f0eee8] pb-2.5">
                    <span className="text-[13.5px] font-semibold text-[#1c1d1f]">
                      {day}
                    </span>
                    <span className="rounded-full bg-[#f4f3ef] px-2 py-0.5 text-[11px] font-medium text-[#5c5f62]">
                      {slots.length}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {slots.length === 0 ? (
                      <p className="text-[12px] text-[#9ca0a5] py-4 text-center">
                        No scheduled sessions
                      </p>
                    ) : (
                      slots.map((slot) => (
                        <button
                          key={`${day}-${slot.course.id}`}
                          type="button"
                          onClick={() =>
                            setSelectedCourse({
                              course: slot.course,
                              enrollment: rows.find(
                                (r) => r.course.id === slot.course.id
                              )?.enrollment,
                            })
                          }
                          className="w-full text-left rounded-xl border border-[#e6e3da] bg-[#faf9f6] p-3 hover:border-[#1d6b52]/50 hover:bg-[#f4f8f6] transition-colors cursor-pointer"
                        >
                          <span className="font-mono text-[11px] font-semibold text-[#1d6b52]">
                            {slot.course.code}
                          </span>
                          <p className="mt-0.5 text-[12.5px] font-medium text-[#1c1d1f] line-clamp-2">
                            {slot.course.title}
                          </p>
                          <p className="mt-1.5 text-[11px] text-[#5c5f62] tabular-nums">
                            {slot.time}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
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
          <div className="flex w-full items-center justify-between gap-2">
            {selectedCourse?.enrollment?.status === "ENROLLED" ? (
              <Button
                variant="danger"
                icon={<MinusCircle className="h-4 w-4" />}
                onClick={() =>
                  setDropTarget({
                    course: selectedCourse.course,
                    enrollment: selectedCourse.enrollment!,
                  })
                }
              >
                Drop Course
              </Button>
            ) : selectedCourse &&
              !enrolledCourseIds.has(selectedCourse.course.id) &&
              selectedCourse.course.status === "OPEN" ? (
              <Button
                variant="primary"
                disabled={enrollingId === selectedCourse.course.id}
                icon={<PlusCircle className="h-4 w-4" />}
                onClick={() => handleSelfEnroll(selectedCourse.course)}
              >
                {enrollingId === selectedCourse.course.id
                  ? "Enrolling..."
                  : "Enroll in Course"}
              </Button>
            ) : (
              <span />
            )}
            <Button
              variant="secondary"
              onClick={() => setSelectedCourse(null)}
            >
              Close
            </Button>
          </div>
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

      {/* Academic Transcript Printable Modal */}
      <Modal
        open={transcriptOpen}
        onClose={() => setTranscriptOpen(false)}
        title="Academic Transcript Summary"
        description={`${student?.firstName ?? ""} ${student?.lastName ?? ""} · ${student?.studentCode ?? ""}`}
        size="lg"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="secondary"
              icon={<Download className="h-4 w-4" />}
              onClick={handleExportTranscriptCsv}
            >
              Export CSV
            </Button>
            <Button
              variant="primary"
              icon={<Printer className="h-4 w-4" />}
              onClick={() => window.print()}
            >
              Print Transcript
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-4 sm:grid-cols-4 text-[12.5px]">
            <div>
              <p className="text-[#75787c]">Faculty</p>
              <p className="font-semibold text-[#1c1d1f] mt-0.5">
                {student?.department ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-[#75787c]">Cohort</p>
              <p className="font-semibold text-[#1c1d1f] mt-0.5">
                {student?.cohort ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-[#75787c]">Total Credits</p>
              <p className="font-semibold text-[#1c1d1f] mt-0.5 tabular-nums">
                {totalCredits} cr
              </p>
            </div>
            <div>
              <p className="text-[#75787c]">Cumulative GPA</p>
              <p className="font-semibold text-[#1d6b52] mt-0.5 tabular-nums">
                {student ? student.gpa.toFixed(2) : "—"} / 4.00
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#eae8e1]">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#faf9f6] text-[11.5px] uppercase tracking-wide text-[#75787c]">
                <tr>
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Course Title</th>
                  <th className="px-4 py-2.5 text-center">Credits</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0eee8] bg-white">
                {rows
                  .filter((r) => r.enrollment.status !== "DROPPED")
                  .map(({ course, enrollment }) => (
                    <tr key={enrollment.id}>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-[#1d6b52]">
                        {course.code}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#1c1d1f]">
                        {course.title}
                      </td>
                      <td className="px-4 py-2.5 text-center tabular-nums">
                        {course.credits}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge label={enrollment.status} />
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                        {enrollment.grade ?? "In Progress"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(dropTarget)}
        onClose={() => setDropTarget(null)}
        onConfirm={handleConfirmDrop}
        title="Drop Course Enrollment"
        description={`Are you sure you want to drop ${dropTarget?.course.code ?? ""} (${dropTarget?.course.title ?? ""})? Your seat will be released.`}
        confirmLabel="Drop Course"
        loading={dropping}
      />
    </AppShell>
  );
}

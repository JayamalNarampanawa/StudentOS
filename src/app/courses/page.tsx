"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  BookOpen,
  Users,
  Pencil,
  Trash2,
  Clock,
  UserPlus,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterControl } from "@/components/ui/FilterControl";
import { DataTable, Column } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { useToast } from "@/components/ui/Toast";
import { useData } from "@/context/DataContext";
import { DEPARTMENTS } from "@/data/seed";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Course, CourseStatus, PaginationMeta, Student } from "@/types";

const PAGE_SIZE = 8;

interface CourseFormState {
  code: string;
  title: string;
  department: string;
  instructor: string;
  credits: string;
  capacity: string;
  schedule: string;
  semester: string;
  status: CourseStatus;
  description: string;
}

const EMPTY_COURSE_FORM: CourseFormState = {
  code: "",
  title: "",
  department: DEPARTMENTS[0],
  instructor: "",
  credits: "3",
  capacity: "30",
  schedule: "Mon / Wed · 10:00 – 11:30",
  semester: "Fall 2026",
  status: "OPEN",
  description: "",
};

function CoursesContent() {
  const { showToast } = useToast();
  const { refreshActivities } = useData();

  const [courses, setCourses] = useState<Course[]>([]);
  const [activeStudents, setActiveStudents] = useState<Student[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseFormState>(EMPTY_COURSE_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [viewingCourse, setViewingCourse] = useState<Course | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (query.trim()) params.set("search", query.trim());
      if (deptFilter !== "ALL") params.set("department", deptFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      const res = await apiFetch<{
        data: Course[];
        pagination: PaginationMeta;
      }>(`/api/courses?${params.toString()}`);
      setCourses(res.data);
      setPagination(res.pagination);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to load courses",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [page, query, deptFilter, statusFilter, showToast]);

  const fetchActiveStudents = useCallback(async () => {
    try {
      const res = await apiFetch<{ data: Student[] }>(
        "/api/students?status=ACTIVE&limit=100"
      );
      setActiveStudents(res.data);
    } catch {
      // Ignore silently
    }
  }, []);

  const loadCourseDetails = useCallback(
    async (courseId: string) => {
      try {
        const res = await apiFetch<{ data: Course }>(
          `/api/courses/${courseId}`
        );
        setViewingCourse(res.data);
      } catch (err) {
        showToast(
          err instanceof ApiClientError
            ? err.message
            : "Unable to load course roster",
          "error"
        );
      }
    },
    [showToast]
  );

  useEffect(() => {
    void fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    void fetchActiveStudents();
  }, [fetchActiveStudents]);

  const hasActiveFilters =
    query.trim() !== "" || deptFilter !== "ALL" || statusFilter !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setDeptFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingCourse(null);
    setForm(EMPTY_COURSE_FORM);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setForm({
      code: course.code,
      title: course.title,
      department: course.department,
      instructor: course.instructor,
      credits: String(course.credits),
      capacity: String(course.capacity),
      schedule: course.schedule,
      semester: course.semester,
      status: course.status === "FULL" ? "OPEN" : course.status,
      description: course.description,
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errs: Record<string, string> = {};
    if (!form.code.trim()) errs.code = "Course code is required.";
    if (!form.title.trim()) errs.title = "Course title is required.";
    if (!form.instructor.trim()) errs.instructor = "Instructor name is required.";
    const creditsNum = Number(form.credits);
    if (Number.isNaN(creditsNum) || creditsNum < 1 || creditsNum > 10) {
      errs.credits = "Credits must be between 1 and 10.";
    }
    const capNum = Number(form.capacity);
    if (Number.isNaN(capNum) || capNum < 1 || capNum > 500) {
      errs.capacity = "Capacity must be between 1 and 500.";
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      department: form.department,
      instructor: form.instructor.trim(),
      credits: Math.round(Number(form.credits)),
      capacity: Math.round(Number(form.capacity)),
      schedule: form.schedule.trim() || "TBD",
      semester: form.semester.trim() || "Fall 2026",
      status: form.status,
      description:
        form.description.trim() || "Syllabus and course details pending update.",
    };

    setSaving(true);
    try {
      if (editingCourse) {
        await apiFetch(`/api/courses/${editingCourse.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        showToast(`Updated ${payload.code} ${payload.title}`);
      } else {
        await apiFetch("/api/courses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast(`Created ${payload.code} ${payload.title}`);
      }
      setFormOpen(false);
      await Promise.all([fetchCourses(), refreshActivities()]);
    } catch (err) {
      if (err instanceof ApiClientError && err.details) {
        setFormErrors(err.details);
      }
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to save course",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const label = `${deleteTarget.code} ${deleteTarget.title}`;
    setSaving(true);
    try {
      await apiFetch(`/api/courses/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (viewingCourse?.id === deleteTarget.id) {
        setViewingCourse(null);
      }
      setDeleteTarget(null);
      showToast(`Deleted ${label}`, "info");
      await Promise.all([fetchCourses(), refreshActivities()]);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to delete course",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const rosterItems = useMemo(() => {
    if (!viewingCourse) return [];
    return (viewingCourse.enrollments ?? []).filter((e) => e.student);
  }, [viewingCourse]);

  const eligibleStudentsToEnroll = useMemo(() => {
    if (!viewingCourse) return [];
    const enrolledIds = new Set(
      (viewingCourse.enrollments ?? [])
        .filter((e) => e.status !== "DROPPED")
        .map((e) => e.studentId)
    );
    return activeStudents.filter((s) => !enrolledIds.has(s.id));
  }, [viewingCourse, activeStudents]);

  useEffect(() => {
    if (eligibleStudentsToEnroll.length > 0) {
      setSelectedStudentId(eligibleStudentsToEnroll[0].id);
    } else {
      setSelectedStudentId("");
    }
  }, [eligibleStudentsToEnroll]);

  const handleEnrollStudentInCourse = async () => {
    if (!viewingCourse || !selectedStudentId) return;
    try {
      await apiFetch("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({
          studentId: selectedStudentId,
          courseId: viewingCourse.id,
        }),
      });
      showToast(`Enrolled student in ${viewingCourse.code}`);
      await Promise.all([
        loadCourseDetails(viewingCourse.id),
        fetchCourses(),
        refreshActivities(),
      ]);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Unable to enroll student",
        "error"
      );
    }
  };

  const handleRemoveFromCourse = async (
    enrollmentId: string,
    studentName: string
  ) => {
    if (!viewingCourse) return;
    try {
      await apiFetch(`/api/enrollments/${enrollmentId}`, {
        method: "DELETE",
      });
      showToast(`Removed ${studentName} from ${viewingCourse.code}`, "info");
      await Promise.all([
        loadCourseDetails(viewingCourse.id),
        fetchCourses(),
        refreshActivities(),
      ]);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Unable to remove student",
        "error"
      );
    }
  };

  const columns: Column<Course>[] = [
    {
      key: "course",
      header: "Course",
      render: (course) => (
        <div className="min-w-[220px]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[#eae8e1] bg-[#faf9f6] px-2.5 py-0.5 font-mono text-[11.5px] font-medium text-[#1d6b52] tabular-nums">
              {course.code}
            </span>
            <span className="font-medium text-[#1c1d1f] truncate">
              {course.title}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#75787c]">
            {course.semester} · {course.credits} credits
          </p>
        </div>
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (course) => (
        <span className="text-[#5c5f62] whitespace-nowrap">
          {course.department}
        </span>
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
      key: "capacity",
      header: "Enrolled",
      render: (course) => {
        const count = course.enrolledCount ?? 0;
        const pct = Math.min(100, Math.round((count / course.capacity) * 100));
        return (
          <div className="w-28 space-y-1">
            <div className="flex items-center justify-between text-[12px] tabular-nums">
              <span className="font-medium text-[#1c1d1f]">
                {count} / {course.capacity}
              </span>
              <span className="text-[#75787c]">{pct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#f2f0ea] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  pct >= 100 ? "bg-[#d97736]" : "bg-[#1d6b52]"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      render: (course) => <StatusBadge label={course.status} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      widthClass: "w-12",
      render: (course) => (
        <DropdownMenu
          ariaLabel={`Actions for ${course.code}`}
          items={[
            {
              label: "Roster & Enrollments",
              icon: <Users className="h-4 w-4" />,
              onClick: () => void loadCourseDetails(course.id),
            },
            {
              label: "Edit Course",
              icon: <Pencil className="h-4 w-4" />,
              onClick: () => openEditModal(course),
            },
            {
              label: "Delete Course",
              icon: <Trash2 className="h-4 w-4" />,
              onClick: () => setDeleteTarget(course),
              danger: true,
              dividerBefore: true,
            },
          ]}
        />
      ),
    },
  ];

  const viewingEnrolledCount = viewingCourse
    ? (viewingCourse.enrollments ?? []).filter((e) => e.status === "ENROLLED")
        .length
    : 0;

  return (
    <AppShell requiredRole="ADMIN">
      <PageHeader
        title="Courses"
        meta={`${pagination.total} courses`}
        description="Organize curriculum offerings, seat capacities, and student rosters."
        actions={
          <Button
            variant="primary"
            pill
            icon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            Create Course
          </Button>
        }
      />

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={query}
          onChange={(val) => {
            setQuery(val);
            setPage(1);
          }}
          placeholder="Search by code, title, or instructor..."
          className="w-full sm:max-w-sm"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <FilterControl
            label="Filter by department"
            value={deptFilter}
            onChange={(val) => {
              setDeptFilter(val);
              setPage(1);
            }}
            options={[
              { value: "ALL", label: "All Departments" },
              ...DEPARTMENTS.map((d) => ({ value: d, label: d })),
            ]}
          />
          <FilterControl
            label="Filter by status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[
              { value: "ALL", label: "All Statuses" },
              { value: "OPEN", label: "Open" },
              { value: "FULL", label: "Full" },
              { value: "DRAFT", label: "Draft" },
              { value: "ARCHIVED", label: "Archived" },
            ]}
          />
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={courses}
        rowKey={(row) => row.id}
        onRowClick={(course) => void loadCourseDetails(course.id)}
        emptyState={
          loading ? (
            <div className="py-14 text-center text-[13.5px] text-[#75787c]">
              Loading courses...
            </div>
          ) : (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="No courses found"
              description={
                hasActiveFilters
                  ? "No courses match your current search or filter settings."
                  : "Create your first course to start enrolling students."
              }
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    Reset filters
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    pill
                    icon={<Plus className="h-4 w-4" />}
                    onClick={openCreateModal}
                  >
                    Create Course
                  </Button>
                )
              }
            />
          )
        }
      />

      <Pagination
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.total}
        pageSize={pagination.limit}
        onPageChange={setPage}
      />

      {/* Create / Edit Course Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCourse ? "Edit Course" : "Create New Course"}
        description={
          editingCourse
            ? `Updating ${editingCourse.code}`
            : "Configure course details, schedule, and seat capacity."
        }
        size="lg"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="course-form"
              loading={saving}
            >
              {editingCourse ? "Save Changes" : "Create Course"}
            </Button>
          </>
        }
      >
        <form id="course-form" onSubmit={handleSaveCourse} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Course Code"
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              error={formErrors.code}
              placeholder="CS-204"
            />
            <div className="sm:col-span-2">
              <Input
                label="Course Title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                error={formErrors.title}
                placeholder="Algorithms & Data Structures"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
            />
            <Input
              label="Instructor"
              required
              value={form.instructor}
              onChange={(e) => setForm({ ...form, instructor: e.target.value })}
              error={formErrors.instructor}
              placeholder="Dr. Arjuna Mendis"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Credits"
              type="number"
              min="1"
              max="10"
              value={form.credits}
              onChange={(e) => setForm({ ...form, credits: e.target.value })}
              error={formErrors.credits}
            />
            <Input
              label="Seat Capacity"
              type="number"
              min="1"
              max="500"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              error={formErrors.capacity}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as CourseStatus })
              }
              options={[
                { value: "OPEN", label: "Open" },
                { value: "DRAFT", label: "Draft" },
                { value: "ARCHIVED", label: "Archived" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Schedule"
              value={form.schedule}
              onChange={(e) => setForm({ ...form, schedule: e.target.value })}
              placeholder="Mon / Wed · 09:30 – 11:00"
            />
            <Input
              label="Semester"
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
              placeholder="Fall 2026"
            />
          </div>

          <Textarea
            label="Course Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Brief overview of topics and learning outcomes..."
          />
        </form>
      </Modal>

      {/* Slide-Over Course Roster & Enrollment Drawer */}
      <Modal
        open={Boolean(viewingCourse)}
        onClose={() => setViewingCourse(null)}
        variant="drawer"
        size="lg"
        title={
          viewingCourse ? `${viewingCourse.code} · ${viewingCourse.title}` : ""
        }
        description={
          viewingCourse
            ? `${viewingCourse.department} · ${viewingCourse.instructor}`
            : undefined
        }
        footer={
          viewingCourse && (
            <>
              <Button
                variant="secondary"
                icon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => {
                  const target = viewingCourse;
                  setViewingCourse(null);
                  openEditModal(target);
                }}
              >
                Edit Course
              </Button>
              <Button
                variant="primary"
                onClick={() => setViewingCourse(null)}
              >
                Done
              </Button>
            </>
          )
        }
      >
        {viewingCourse && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge
                  label={
                    viewingCourse.status === "OPEN" &&
                    viewingEnrolledCount >= viewingCourse.capacity
                      ? "FULL"
                      : viewingCourse.status
                  }
                />
                <span className="text-[12.5px] font-medium text-[#1c1d1f] tabular-nums">
                  {viewingEnrolledCount} / {viewingCourse.capacity} seats filled
                </span>
              </div>
              <p className="text-[13px] text-[#5c5f62] leading-5">
                {viewingCourse.description}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-[12px] text-[#75787c]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {viewingCourse.schedule}
                </span>
                <span>
                  {viewingCourse.semester} · {viewingCourse.credits} credits
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-[13.5px] font-medium text-[#1c1d1f] mb-2.5">
                Enroll Student
              </h3>
              {viewingCourse.status === "DRAFT" ||
              viewingCourse.status === "ARCHIVED" ? (
                <p className="rounded-xl border border-[#efede7] bg-[#faf9f6] px-3.5 py-2.5 text-[12.5px] text-[#75787c]">
                  Set course status to Open before enrolling students.
                </p>
              ) : viewingEnrolledCount >= viewingCourse.capacity ? (
                <p className="rounded-xl border border-[#f5dfa3] bg-[#fffbeb] px-3.5 py-2.5 text-[12.5px] text-[#92400e]">
                  This course has reached maximum capacity. Increase capacity to
                  enroll more students.
                </p>
              ) : eligibleStudentsToEnroll.length > 0 ? (
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    aria-label="Select student to enroll"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="h-10 flex-1 rounded-xl border border-[#eae8e1] bg-[#fcfcfa] px-3 text-[13px] text-[#1c1d1f] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]"
                  >
                    {eligibleStudentsToEnroll.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.firstName} {s.lastName} ({s.studentCode}) —{" "}
                        {s.department}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="primary"
                    icon={<UserPlus className="h-4 w-4" />}
                    onClick={() => void handleEnrollStudentInCourse()}
                  >
                    Enroll
                  </Button>
                </div>
              ) : (
                <p className="rounded-xl border border-[#efede7] bg-[#faf9f6] px-3.5 py-2.5 text-[12.5px] text-[#75787c]">
                  All active students are already enrolled in this course.
                </p>
              )}
            </div>

            <div>
              <h3 className="text-[13.5px] font-medium text-[#1c1d1f] mb-2.5">
                Enrolled Students ({rosterItems.length})
              </h3>
              {rosterItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d8d5cc] py-8 text-center">
                  <Users className="mx-auto h-5 w-5 text-[#a1a1aa]" />
                  <p className="mt-2 text-[13px] text-[#75787c]">
                    No students enrolled in this course yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#f0eee8] rounded-2xl border border-[#eae8e1] bg-white">
                  {rosterItems.map((enrollment) => {
                    const student = enrollment.student;
                    if (!student) return null;
                    const fullName = `${student.firstName} ${student.lastName}`;
                    return (
                      <div
                        key={enrollment.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={fullName} size="sm" />
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-medium text-[#1c1d1f] truncate">
                              {fullName}
                            </p>
                            <p className="text-[12px] text-[#75787c] tabular-nums">
                              {student.studentCode} · {student.department}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge label={enrollment.status} />
                          <button
                            type="button"
                            onClick={() =>
                              void handleRemoveFromCourse(
                                enrollment.id,
                                fullName
                              )
                            }
                            title="Remove from course"
                            aria-label={`Remove ${fullName} from course`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#75787c] hover:bg-[#fef2f2] hover:text-[#b91c1c] transition-colors cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Course Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        loading={saving}
        title="Delete Course"
        description={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.code} (${deleteTarget.title})? Existing enrollments for this course will also be removed.`
            : ""
        }
        confirmLabel="Delete Course"
      />
    </AppShell>
  );
}

export default function CoursesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f3ef] text-[13.5px] text-[#75787c]">
          Loading courses...
        </div>
      }
    >
      <CoursesContent />
    </Suspense>
  );
}

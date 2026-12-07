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
import { Course, CourseStatus } from "@/types";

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
  const {
    courses,
    students,
    addCourse,
    updateCourse,
    deleteCourse,
    enrollStudent,
    unenrollStudent,
    getCourseEnrollments,
    getCourseEnrollmentCount,
  } = useData();

  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseFormState>(EMPTY_COURSE_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [viewingCourseId, setViewingCourseId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);

  const getEffectiveStatus = useCallback(
    (course: Course): CourseStatus => {
      if (course.status === "OPEN") {
        const enrolled = getCourseEnrollmentCount(course.id);
        if (enrolled >= course.capacity) return "FULL";
      }
      return course.status;
    },
    [getCourseEnrollmentCount]
  );

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesQuery =
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.instructor.toLowerCase().includes(q);
      const matchesDept = deptFilter === "ALL" || c.department === deptFilter;
      const effectiveStatus = getEffectiveStatus(c);
      const matchesStatus =
        statusFilter === "ALL" || effectiveStatus === statusFilter;
      return matchesQuery && matchesDept && matchesStatus;
    });
  }, [courses, query, deptFilter, statusFilter, getEffectiveStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCourses = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCourses.slice(start, start + PAGE_SIZE);
  }, [filteredCourses, safePage]);

  const viewingCourse = useMemo(
    () => courses.find((c) => c.id === viewingCourseId) ?? null,
    [courses, viewingCourseId]
  );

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
      status: course.status,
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

  const handleSaveCourse = (e: React.FormEvent) => {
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

    if (editingCourse) {
      updateCourse(editingCourse.id, payload);
      showToast(`Updated ${payload.code} ${payload.title}`);
    } else {
      addCourse(payload);
      showToast(`Created ${payload.code} ${payload.title}`);
    }
    setFormOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const label = `${deleteTarget.code} ${deleteTarget.title}`;
    deleteCourse(deleteTarget.id);
    if (viewingCourseId === deleteTarget.id) {
      setViewingCourseId(null);
    }
    setDeleteTarget(null);
    showToast(`Deleted ${label}`, "info");
  };

  const rosterItems = useMemo(() => {
    if (!viewingCourse) return [];
    return getCourseEnrollments(viewingCourse.id)
      .map((enrollment) => ({
        enrollment,
        student: students.find((s) => s.id === enrollment.studentId),
      }))
      .filter((item) => item.student !== undefined);
  }, [viewingCourse, getCourseEnrollments, students]);

  const eligibleStudentsToEnroll = useMemo(() => {
    if (!viewingCourse) return [];
    const enrolledIds = new Set(
      getCourseEnrollments(viewingCourse.id)
        .filter((e) => e.status !== "DROPPED")
        .map((e) => e.studentId)
    );
    return students.filter(
      (s) => s.status === "ACTIVE" && !enrolledIds.has(s.id)
    );
  }, [viewingCourse, getCourseEnrollments, students]);

  useEffect(() => {
    if (eligibleStudentsToEnroll.length > 0) {
      setSelectedStudentId(eligibleStudentsToEnroll[0].id);
    } else {
      setSelectedStudentId("");
    }
  }, [eligibleStudentsToEnroll]);

  const handleEnrollStudentInCourse = () => {
    if (!viewingCourse || !selectedStudentId) return;
    const res = enrollStudent(selectedStudentId, viewingCourse.id);
    if (!res.ok) {
      showToast(res.error ?? "Unable to enroll student", "error");
      return;
    }
    showToast(`Enrolled student in ${viewingCourse.code}`);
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
          <p className="mt-0.5 text-[12px] text-[#71717a]">
            {course.semester} · {course.credits} credits
          </p>
        </div>
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (course) => (
        <span className="text-[#52525b] whitespace-nowrap">
          {course.department}
        </span>
      ),
    },
    {
      key: "instructor",
      header: "Instructor",
      render: (course) => (
        <span className="text-[#18181b] whitespace-nowrap">
          {course.instructor}
        </span>
      ),
    },
    {
      key: "schedule",
      header: "Schedule",
      render: (course) => (
        <span className="text-[12.5px] text-[#52525b] whitespace-nowrap tabular-nums">
          {course.schedule}
        </span>
      ),
    },
    {
      key: "capacity",
      header: "Enrolled",
      render: (course) => {
        const count = getCourseEnrollmentCount(course.id);
        const pct = Math.min(100, Math.round((count / course.capacity) * 100));
        return (
          <div className="w-28 space-y-1">
            <div className="flex items-center justify-between text-[12px] tabular-nums">
              <span className="font-medium text-[#18181b]">
                {count} / {course.capacity}
              </span>
              <span className="text-[#71717a]">{pct}%</span>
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
      render: (course) => <StatusBadge label={getEffectiveStatus(course)} />,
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
              onClick: () => setViewingCourseId(course.id),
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

  return (
    <AppShell requiredRole="ADMIN">
      <PageHeader
        title="Courses"
        meta={`${courses.length} courses`}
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
        data={paginatedCourses}
        rowKey={(row) => row.id}
        onRowClick={(course) => setViewingCourseId(course.id)}
        emptyState={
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
                  icon={<Plus className="h-4 w-4" />}
                  onClick={openCreateModal}
                >
                  Create Course
                </Button>
              )
            }
          />
        }
      />

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filteredCourses.length}
        pageSize={PAGE_SIZE}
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
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="course-form">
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
        onClose={() => setViewingCourseId(null)}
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
                  setViewingCourseId(null);
                  openEditModal(target);
                }}
              >
                Edit Course
              </Button>
              <Button
                variant="primary"
                onClick={() => setViewingCourseId(null)}
              >
                Done
              </Button>
            </>
          )
        }
      >
        {viewingCourse && (
          <div className="space-y-6">
            {/* Course Metadata Card */}
            <div className="rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge label={getEffectiveStatus(viewingCourse)} />
                <span className="text-[12.5px] font-medium text-[#18181b] tabular-nums">
                  {getCourseEnrollmentCount(viewingCourse.id)} /{" "}
                  {viewingCourse.capacity} seats filled
                </span>
              </div>
              <p className="text-[13px] text-[#52525b] leading-5">
                {viewingCourse.description}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-[12px] text-[#71717a]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {viewingCourse.schedule}
                </span>
                <span>
                  {viewingCourse.semester} · {viewingCourse.credits} credits
                </span>
              </div>
            </div>

            {/* Enroll Student Control */}
            <div>
              <h3 className="text-[13.5px] font-medium text-[#18181b] mb-2.5">
                Enroll Student
              </h3>
              {viewingCourse.status === "DRAFT" ||
              viewingCourse.status === "ARCHIVED" ? (
                <p className="rounded-lg border border-[#efefe9] bg-[#fafaf8] px-3.5 py-2.5 text-[12.5px] text-[#71717a]">
                  Set course status to Open before enrolling students.
                </p>
              ) : getCourseEnrollmentCount(viewingCourse.id) >=
                viewingCourse.capacity ? (
                <p className="rounded-lg border border-[#f5dfa3] bg-[#fffbeb] px-3.5 py-2.5 text-[12.5px] text-[#92400e]">
                  This course has reached maximum capacity. Increase capacity to enroll more students.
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
                        {s.firstName} {s.lastName} ({s.studentCode}) — {s.department}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="primary"
                    icon={<UserPlus className="h-4 w-4" />}
                    onClick={handleEnrollStudentInCourse}
                  >
                    Enroll
                  </Button>
                </div>
              ) : (
                <p className="rounded-lg border border-[#efefe9] bg-[#fafaf8] px-3.5 py-2.5 text-[12.5px] text-[#71717a]">
                  All active students are already enrolled in this course.
                </p>
              )}
            </div>

            {/* Course Roster */}
            <div>
              <h3 className="text-[13.5px] font-medium text-[#18181b] mb-2.5">
                Enrolled Students ({rosterItems.length})
              </h3>
              {rosterItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d4d4cc] py-8 text-center">
                  <Users className="mx-auto h-5 w-5 text-[#a1a1aa]" />
                  <p className="mt-2 text-[13px] text-[#71717a]">
                    No students enrolled in this course yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#f0eee8] rounded-2xl border border-[#eae8e1] bg-white">
                  {rosterItems.map(({ enrollment, student }) => {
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
                            <p className="text-[13.5px] font-medium text-[#18181b] truncate">
                              {fullName}
                            </p>
                            <p className="text-[12px] text-[#71717a] tabular-nums">
                              {student.studentCode} · {student.department}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge label={enrollment.status} />
                          <button
                            type="button"
                            onClick={() => {
                              unenrollStudent(enrollment.id);
                              showToast(
                                `Removed ${fullName} from ${viewingCourse.code}`,
                                "info"
                              );
                            }}
                            title="Remove from course"
                            aria-label={`Remove ${fullName} from course`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#71717a] hover:bg-[#fef2f2] hover:text-[#b91c1c] transition-colors cursor-pointer"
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
        onConfirm={handleConfirmDelete}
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

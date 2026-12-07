"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Plus, BookOpen, Users, Pencil, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterControl } from "@/components/ui/FilterControl";
import { DataTable, Column } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import type { CoursePayload } from "@/components/courses/CourseFormModal";
import { useData } from "@/context/DataContext";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { DEPARTMENTS } from "@/data/seed";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { getCached, invalidateCache, setCached } from "@/lib/query-cache";
import { Course, PaginationMeta, Student } from "@/types";

const CourseFormModal = dynamic(() =>
  import("@/components/courses/CourseFormModal").then((m) => m.CourseFormModal)
);

const CourseRosterDrawer = dynamic(() =>
  import("@/components/courses/CourseRosterDrawer").then(
    (m) => m.CourseRosterDrawer
  )
);

const PAGE_SIZE = 8;

function CoursesContent() {
  const { showToast } = useToast();
  const { refreshActivities } = useData();

  const initialCache = getCached<{ data: Course[]; pagination: PaginationMeta }>(
    `/api/courses?page=1&limit=${PAGE_SIZE}`
  );
  const [courses, setCourses] = useState<Course[]>(initialCache?.data ?? []);
  const [activeStudents, setActiveStudents] = useState<Student[]>(
    () =>
      getCached<{ data: Student[] }>("/api/students?status=ACTIVE&limit=100")
        ?.data ?? []
  );
  const [pagination, setPagination] = useState<PaginationMeta>(
    initialCache?.pagination ?? {
      page: 1,
      limit: PAGE_SIZE,
      total: 0,
      totalPages: 1,
    }
  );
  const [loading, setLoading] = useState(initialCache === null);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 250);
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [serverErrors, setServerErrors] = useState<
    Record<string, string> | undefined
  >(undefined);

  const [viewingCourse, setViewingCourse] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);

  const fetchCourses = useCallback(
    async (signal?: AbortSignal) => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (debouncedQuery.trim()) params.set("search", debouncedQuery.trim());
      if (deptFilter !== "ALL") params.set("department", deptFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      const url = `/api/courses?${params.toString()}`;

      const cached = getCached<{ data: Course[]; pagination: PaginationMeta }>(url);
      if (cached) {
        setCourses(cached.data);
        setPagination(cached.pagination);
        setLoading(false);
      } else {
        setLoading(true);
      }

      try {
        const res = await apiFetch<{
          data: Course[];
          pagination: PaginationMeta;
        }>(url, { signal });
        setCached(url, res);
        setCourses(res.data);
        setPagination(res.pagination);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        showToast(
          err instanceof ApiClientError ? err.message : "Failed to load courses",
          "error"
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, debouncedQuery, deptFilter, statusFilter, showToast]
  );

  const fetchActiveStudents = useCallback(async () => {
    try {
      const url = "/api/students?status=ACTIVE&limit=100";
      const res = await apiFetch<{ data: Student[] }>(url);
      setCached(url, res);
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
    const controller = new AbortController();
    void fetchCourses(controller.signal);
    return () => controller.abort();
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
    setServerErrors(undefined);
    setFormOpen(true);
  };

  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setServerErrors(undefined);
    setFormOpen(true);
  };

  const handleSaveCourse = async (payload: CoursePayload) => {
    setSaving(true);
    setServerErrors(undefined);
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
      invalidateCache("/api/courses", "/api/dashboard", "/api/enrollments", "/api/audit-logs");
      await Promise.all([fetchCourses(), refreshActivities()]);
    } catch (err) {
      if (err instanceof ApiClientError && err.details) {
        setServerErrors(err.details);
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
      await apiFetch(`/api/courses/${deleteTarget.id}`, { method: "DELETE" });
      if (viewingCourse?.id === deleteTarget.id) {
        setViewingCourse(null);
      }
      setDeleteTarget(null);
      showToast(`Deleted ${label}`, "info");
      invalidateCache("/api/courses", "/api/students", "/api/dashboard", "/api/enrollments", "/api/audit-logs");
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

  const handleEnrollStudentInCourse = async (
    studentId: string,
    courseId: string
  ) => {
    try {
      await apiFetch("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({ studentId, courseId }),
      });
      showToast(`Enrolled student in ${viewingCourse?.code ?? "course"}`);
      invalidateCache("/api/courses", "/api/students", "/api/dashboard", "/api/enrollments", "/api/audit-logs");
      await Promise.all([
        loadCourseDetails(courseId),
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
      await apiFetch(`/api/enrollments/${enrollmentId}`, { method: "DELETE" });
      showToast(`Removed ${studentName} from ${viewingCourse.code}`, "info");
      invalidateCache("/api/courses", "/api/students", "/api/dashboard", "/api/enrollments", "/api/audit-logs");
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

      {loading && courses.length === 0 ? (
        <TableSkeleton rows={8} columns={6} />
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <DataTable
            columns={columns}
            data={courses}
            rowKey={(row) => row.id}
            onRowClick={(course) => void loadCourseDetails(course.id)}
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
                      pill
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
        </div>
      )}

      <Pagination
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.total}
        pageSize={pagination.limit}
        onPageChange={setPage}
      />

      {formOpen && (
        <CourseFormModal
          open={formOpen}
          editingCourse={editingCourse}
          saving={saving}
          serverErrors={serverErrors}
          onClose={() => setFormOpen(false)}
          onSubmit={handleSaveCourse}
        />
      )}

      {viewingCourse && (
        <CourseRosterDrawer
          course={viewingCourse}
          activeStudents={activeStudents}
          onClose={() => setViewingCourse(null)}
          onEdit={openEditModal}
          onEnroll={handleEnrollStudentInCourse}
          onRemove={handleRemoveFromCourse}
        />
      )}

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
    <Suspense fallback={<TableSkeleton rows={8} columns={6} />}>
      <CoursesContent />
    </Suspense>
  );
}

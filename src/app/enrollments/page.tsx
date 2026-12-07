"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Download,
  ClipboardList,
  Pencil,
  Trash2,
  Award,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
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
import { Input, Select } from "@/components/ui/FormControls";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useData } from "@/context/DataContext";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { getCached, invalidateCache, setCached } from "@/lib/query-cache";
import {
  Course,
  EnrollmentStatus,
  PaginationMeta,
  Student,
} from "@/types";
import { exportToCsv, formatDate } from "@/lib/utils";

const PAGE_SIZE = 10;

interface EnrollmentRow {
  id: string;
  studentId: string;
  courseId: string;
  enrolledAt: string;
  status: EnrollmentStatus;
  grade?: string;
  progress: number;
  student: {
    id: string;
    studentCode: string;
    firstName: string;
    lastName: string;
    email: string;
    department: string;
    cohort: string;
  };
  course: {
    id: string;
    code: string;
    title: string;
    department: string;
    instructor: string;
    credits: number;
    semester: string;
  };
}

const GRADE_OPTIONS = [
  { value: "", label: "Not graded yet" },
  { value: "A+", label: "A+" },
  { value: "A", label: "A" },
  { value: "A-", label: "A-" },
  { value: "B+", label: "B+" },
  { value: "B", label: "B" },
  { value: "B-", label: "B-" },
  { value: "C+", label: "C+" },
  { value: "C", label: "C" },
  { value: "P", label: "Pass (P)" },
];

export default function EnrollmentsPage() {
  const { showToast } = useToast();
  const { refreshActivities } = useData();

  const initialCache = getCached<{
    data: EnrollmentRow[];
    pagination: PaginationMeta;
  }>(`/api/enrollments?page=1&limit=${PAGE_SIZE}`);
  const [rows, setRows] = useState<EnrollmentRow[]>(initialCache?.data ?? []);
  const [students, setStudents] = useState<Student[]>(
    () =>
      getCached<{ data: Student[] }>("/api/students?status=ACTIVE&limit=100")
        ?.data ?? []
  );
  const [courses, setCourses] = useState<Course[]>(
    () => getCached<{ data: Course[] }>("/api/courses?limit=100")?.data ?? []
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
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  // New enrollment modal
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");

  // Edit grade / progress modal
  const [editingRow, setEditingRow] = useState<EnrollmentRow | null>(null);
  const [editStatus, setEditStatus] = useState<EnrollmentStatus>("ENROLLED");
  const [editGrade, setEditGrade] = useState("");
  const [editProgress, setEditProgress] = useState("0");

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<EnrollmentRow | null>(null);

  const fetchEnrollments = useCallback(
    async (signal?: AbortSignal) => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (debouncedQuery.trim()) params.set("search", debouncedQuery.trim());
      if (courseFilter !== "ALL") params.set("courseId", courseFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      const url = `/api/enrollments?${params.toString()}`;

      const cached = getCached<{
        data: EnrollmentRow[];
        pagination: PaginationMeta;
      }>(url);
      if (cached) {
        setRows(cached.data);
        setPagination(cached.pagination);
        setLoading(false);
      } else {
        setLoading(true);
      }

      try {
        const res = await apiFetch<{
          data: EnrollmentRow[];
          pagination: PaginationMeta;
        }>(url, { signal });
        setCached(url, res);
        setRows(res.data);
        setPagination(res.pagination);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        showToast(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load enrollments",
          "error"
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, debouncedQuery, courseFilter, statusFilter, showToast]
  );

  const fetchLookups = useCallback(async () => {
    try {
      const stuUrl = "/api/students?status=ACTIVE&limit=100";
      const crsUrl = "/api/courses?limit=100";
      const [stuRes, crsRes] = await Promise.all([
        apiFetch<{ data: Student[] }>(stuUrl),
        apiFetch<{ data: Course[] }>(crsUrl),
      ]);
      setCached(stuUrl, stuRes);
      setCached(crsUrl, crsRes);
      setStudents(stuRes.data);
      setCourses(crsRes.data);
    } catch {
      // Ignore silently
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchEnrollments(controller.signal);
    return () => controller.abort();
  }, [fetchEnrollments]);

  useEffect(() => {
    void fetchLookups();
  }, [fetchLookups]);

  const openCourses = useMemo(
    () =>
      courses.filter(
        (c) => c.status === "OPEN" && (c.enrolledCount ?? 0) < c.capacity
      ),
    [courses]
  );

  const openEnrollModal = () => {
    setSelectedStudentId(students[0]?.id ?? "");
    setSelectedCourseId(openCourses[0]?.id ?? "");
    setEnrollOpen(true);
  };

  const handleCreateEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || !selectedCourseId) return;
    setSaving(true);
    try {
      await apiFetch("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({
          studentId: selectedStudentId,
          courseId: selectedCourseId,
        }),
      });
      showToast("Student enrolled successfully");
      setEnrollOpen(false);
      invalidateCache("/api/enrollments", "/api/students", "/api/courses", "/api/dashboard", "/api/audit-logs");
      await Promise.all([
        fetchEnrollments(),
        fetchLookups(),
        refreshActivities(),
      ]);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Unable to enroll student",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const openGradeModal = (row: EnrollmentRow) => {
    setEditingRow(row);
    setEditStatus(row.status);
    setEditGrade(row.grade ?? "");
    setEditProgress(String(row.progress));
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    const progressNum = Math.min(100, Math.max(0, Number(editProgress) || 0));
    setSaving(true);
    try {
      await apiFetch(`/api/enrollments/${editingRow.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: editStatus,
          grade: editGrade ? editGrade : null,
          progress: editStatus === "COMPLETED" ? 100 : Math.round(progressNum),
        }),
      });
      showToast(
        `Updated ${editingRow.student.firstName}'s record in ${editingRow.course.code}`
      );
      setEditingRow(null);
      invalidateCache("/api/enrollments", "/api/students", "/api/dashboard", "/api/audit-logs");
      await Promise.all([fetchEnrollments(), refreshActivities()]);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to update record",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEnrollment = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiFetch(`/api/enrollments/${deleteTarget.id}`, {
        method: "DELETE",
      });
      showToast(
        `Removed ${deleteTarget.student.firstName} from ${deleteTarget.course.code}`,
        "info"
      );
      setDeleteTarget(null);
      invalidateCache("/api/enrollments", "/api/students", "/api/courses", "/api/dashboard", "/api/audit-logs");
      await Promise.all([
        fetchEnrollments(),
        fetchLookups(),
        refreshActivities(),
      ]);
    } catch (err) {
      showToast(
        err instanceof ApiClientError
          ? err.message
          : "Failed to remove enrollment",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      "enrollments-export.csv",
      rows.map((r) => ({
        StudentID: r.student.studentCode,
        StudentName: `${r.student.firstName} ${r.student.lastName}`,
        CourseCode: r.course.code,
        CourseTitle: r.course.title,
        EnrolledAt: r.enrolledAt,
        Progress: `${r.progress}%`,
        Grade: r.grade ?? "—",
        Status: r.status,
      }))
    );
    showToast(`Exported ${rows.length} enrollment records`);
  };

  const hasActiveFilters =
    query.trim() !== "" || courseFilter !== "ALL" || statusFilter !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setCourseFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const summary = useMemo(() => {
    const completed = rows.filter((r) => r.status === "COMPLETED").length;
    const graded = rows.filter((r) => Boolean(r.grade)).length;
    const avgProg =
      rows.length > 0
        ? Math.round(
            rows.reduce((acc, r) => acc + r.progress, 0) / rows.length
          )
        : 0;
    return { completed, graded, avgProg };
  }, [rows]);

  const columns: Column<EnrollmentRow>[] = [
    {
      key: "student",
      header: "Student",
      render: (row) => {
        const name = `${row.student.firstName} ${row.student.lastName}`;
        return (
          <div className="flex items-center gap-3 min-w-[190px]">
            <Avatar name={name} size="sm" />
            <div className="min-w-0">
              <p className="font-medium text-[#1c1d1f] truncate">{name}</p>
              <p className="font-mono text-[11.5px] text-[#75787c] tabular-nums">
                {row.student.studentCode}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "course",
      header: "Course",
      render: (row) => (
        <div className="min-w-[200px]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[#eae8e1] bg-[#faf9f6] px-2.5 py-0.5 font-mono text-[11.5px] font-medium text-[#1d6b52]">
              {row.course.code}
            </span>
            <span className="font-medium text-[#1c1d1f] truncate">
              {row.course.title}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#75787c]">
            {row.course.instructor} · {row.course.credits} credits
          </p>
        </div>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (row) => (
        <div className="w-28 space-y-1">
          <div className="flex items-center justify-between text-[12px] tabular-nums">
            <span className="font-medium text-[#1c1d1f]">{row.progress}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#f2f0ea] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1d6b52]"
              style={{ width: `${row.progress}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: "grade",
      header: "Grade",
      align: "center",
      render: (row) =>
        row.grade ? (
          <span className="inline-flex items-center rounded-full bg-[#fdf1e8] px-2.5 py-0.5 text-[12px] font-semibold text-[#c25e22]">
            {row.grade}
          </span>
        ) : (
          <span className="text-[12.5px] text-[#a1a1aa]">—</span>
        ),
    },
    {
      key: "enrolledAt",
      header: "Enrolled",
      render: (row) => (
        <span className="text-[12.5px] text-[#5c5f62] tabular-nums whitespace-nowrap">
          {formatDate(row.enrolledAt)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      render: (row) => <StatusBadge label={row.status} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      widthClass: "w-12",
      render: (row) => (
        <DropdownMenu
          ariaLabel={`Actions for ${row.student.firstName} in ${row.course.code}`}
          items={[
            {
              label: "Update Grade & Progress",
              icon: <Pencil className="h-4 w-4" />,
              onClick: () => openGradeModal(row),
            },
            {
              label: "Remove Enrollment",
              icon: <Trash2 className="h-4 w-4" />,
              onClick: () => setDeleteTarget(row),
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
        title="Enrollments & Grades"
        meta={`${pagination.total} records`}
        description="Assign students to courses and record academic progress and grades."
        actions={
          <>
            <Button
              variant="secondary"
              pill
              icon={<Download className="h-4 w-4" />}
              onClick={handleExportCsv}
              disabled={rows.length === 0}
            >
              Export CSV
            </Button>
            <Button
              variant="primary"
              pill
              icon={<Plus className="h-4 w-4" />}
              onClick={openEnrollModal}
            >
              Enroll Student
            </Button>
          </>
        }
      />

      {loading && rows.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Matching Enrollments"
            value={pagination.total}
            icon={<ClipboardList className="h-[18px] w-[18px]" />}
            iconTone="peach"
            trend="Current view"
            trendTone="peach"
          />
          <StatCard
            label="Completed (This Page)"
            value={summary.completed}
            icon={<CheckCircle2 className="h-[18px] w-[18px]" />}
            iconTone="emerald"
            trend={`${summary.graded} graded`}
            trendTone="positive"
          />
          <StatCard
            label="Average Progress"
            value={`${summary.avgProg}%`}
            icon={<TrendingUp className="h-[18px] w-[18px]" />}
            iconTone="charcoal"
            trend="Term completion"
            trendTone="neutral"
          />
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={query}
          onChange={(val) => {
            setQuery(val);
            setPage(1);
          }}
          placeholder="Search by student, ID, or course code..."
          className="w-full sm:max-w-sm"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <FilterControl
            label="Filter by course"
            value={courseFilter}
            onChange={(val) => {
              setCourseFilter(val);
              setPage(1);
            }}
            options={[
              { value: "ALL", label: "All Courses" },
              ...courses.map((c) => ({
                value: c.id,
                label: `${c.code} · ${c.title}`,
              })),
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
              { value: "ENROLLED", label: "Enrolled" },
              { value: "COMPLETED", label: "Completed" },
              { value: "DROPPED", label: "Dropped" },
            ]}
          />
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {loading && rows.length === 0 ? (
        <TableSkeleton rows={8} columns={6} />
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <DataTable
            columns={columns}
            data={rows}
            rowKey={(row) => row.id}
            onRowClick={openGradeModal}
            emptyState={
              <EmptyState
                icon={<Award className="h-5 w-5" />}
                title="No enrollment records found"
                description={
                  hasActiveFilters
                    ? "No enrollments match your current search or filter settings."
                    : "Enroll a student into an open course to start tracking progress."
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
                      onClick={openEnrollModal}
                    >
                      Enroll Student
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

      {/* Enroll Student Modal */}
      <Modal
        open={enrollOpen}
        onClose={() => setEnrollOpen(false)}
        title="Enroll Student in Course"
        description="Assign an active student to an open course with available seats."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setEnrollOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="enroll-form"
              loading={saving}
              disabled={!selectedStudentId || !selectedCourseId}
            >
              Confirm Enrollment
            </Button>
          </>
        }
      >
        <form
          id="enroll-form"
          onSubmit={handleCreateEnrollment}
          className="space-y-4"
        >
          <Select
            label="Active Student"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            options={
              students.length > 0
                ? students.map((s) => ({
                    value: s.id,
                    label: `${s.firstName} ${s.lastName} (${s.studentCode})`,
                  }))
                : [{ value: "", label: "No active students available" }]
            }
          />
          <Select
            label="Open Course"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            options={
              openCourses.length > 0
                ? openCourses.map((c) => ({
                    value: c.id,
                    label: `${c.code} — ${c.title} (${c.enrolledCount ?? 0}/${c.capacity})`,
                  }))
                : [{ value: "", label: "No open courses with seats available" }]
            }
          />
        </form>
      </Modal>

      {/* Edit Grade & Progress Modal */}
      <Modal
        open={Boolean(editingRow)}
        onClose={() => setEditingRow(null)}
        title="Update Academic Progress & Grade"
        description={
          editingRow
            ? `${editingRow.student.firstName} ${editingRow.student.lastName} · ${editingRow.course.code} ${editingRow.course.title}`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setEditingRow(null)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="grade-form"
              loading={saving}
            >
              Save Assessment
            </Button>
          </>
        }
      >
        <form id="grade-form" onSubmit={handleSaveGrade} className="space-y-4">
          <Select
            label="Enrollment Status"
            value={editStatus}
            onChange={(e) =>
              setEditStatus(e.target.value as EnrollmentStatus)
            }
            options={[
              { value: "ENROLLED", label: "Enrolled" },
              { value: "COMPLETED", label: "Completed" },
              { value: "DROPPED", label: "Dropped" },
            ]}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Progress (%)"
              type="number"
              min="0"
              max="100"
              value={editStatus === "COMPLETED" ? "100" : editProgress}
              disabled={editStatus === "COMPLETED"}
              onChange={(e) => setEditProgress(e.target.value)}
            />
            <Select
              label="Letter Grade"
              value={editGrade}
              onChange={(e) => setEditGrade(e.target.value)}
              options={GRADE_OPTIONS}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteEnrollment()}
        loading={saving}
        title="Remove Enrollment"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.student.firstName} ${deleteTarget.student.lastName} from ${deleteTarget.course.code} (${deleteTarget.course.title})?`
            : ""
        }
        confirmLabel="Remove Enrollment"
      />
    </AppShell>
  );
}

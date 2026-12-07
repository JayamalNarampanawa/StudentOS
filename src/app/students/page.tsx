"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams, useRouter } from "next/navigation";
import { Plus, Download, Eye, Pencil, Trash2, Users } from "lucide-react";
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
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import type { StudentPayload } from "@/components/students/StudentFormModal";
import { useData } from "@/context/DataContext";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { DEPARTMENTS } from "@/data/seed";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { getCached, invalidateCache, setCached } from "@/lib/query-cache";
import { Course, PaginationMeta, Student } from "@/types";
import { exportToCsv } from "@/lib/utils";

const StudentFormModal = dynamic(() =>
  import("@/components/students/StudentFormModal").then(
    (m) => m.StudentFormModal
  )
);

const StudentDetailDrawer = dynamic(() =>
  import("@/components/students/StudentDetailDrawer").then(
    (m) => m.StudentDetailDrawer
  )
);

const PAGE_SIZE = 8;

function StudentsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const { refreshActivities } = useData();

  const initialCache = getCached<{ data: Student[]; pagination: PaginationMeta }>(
    `/api/students?page=1&limit=${PAGE_SIZE}`
  );
  const [students, setStudents] = useState<Student[]>(initialCache?.data ?? []);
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

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const debouncedQuery = useDebouncedValue(query, 250);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [deptFilter, setDeptFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [serverErrors, setServerErrors] = useState<
    Record<string, string> | undefined
  >(undefined);

  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const fetchStudents = useCallback(
    async (signal?: AbortSignal) => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (debouncedQuery.trim()) params.set("search", debouncedQuery.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (deptFilter !== "ALL") params.set("department", deptFilter);
      const url = `/api/students?${params.toString()}`;

      const cached = getCached<{ data: Student[]; pagination: PaginationMeta }>(url);
      if (cached) {
        setStudents(cached.data);
        setPagination(cached.pagination);
        setLoading(false);
      } else {
        setLoading(true);
      }

      try {
        const res = await apiFetch<{
          data: Student[];
          pagination: PaginationMeta;
        }>(url, { signal });
        setCached(url, res);
        setStudents(res.data);
        setPagination(res.pagination);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        showToast(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load students",
          "error"
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, debouncedQuery, statusFilter, deptFilter, showToast]
  );

  const fetchCourses = useCallback(async () => {
    try {
      const res = await apiFetch<{ data: Course[] }>("/api/courses?limit=100");
      setCached("/api/courses?limit=100", res);
      setCourses(res.data);
    } catch {
      // Ignore silently
    }
  }, []);

  const loadStudentDetails = useCallback(
    async (studentId: string) => {
      try {
        const res = await apiFetch<{ data: Student }>(
          `/api/students/${studentId}`
        );
        setViewingStudent(res.data);
      } catch (err) {
        showToast(
          err instanceof ApiClientError
            ? err.message
            : "Unable to load student details",
          "error"
        );
      }
    },
    [showToast]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchStudents(controller.signal);
    return () => controller.abort();
  }, [fetchStudents]);

  useEffect(() => {
    void fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    const qParam = searchParams.get("q");
    if (qParam !== null) {
      setQuery(qParam);
      setPage(1);
    }
    const viewParam = searchParams.get("view");
    if (viewParam) {
      void loadStudentDetails(viewParam);
    }
    if (searchParams.get("action") === "new") {
      setEditingStudent(null);
      setServerErrors(undefined);
      setFormOpen(true);
    }
  }, [searchParams, loadStudentDetails]);

  const hasActiveFilters =
    query.trim() !== "" || statusFilter !== "ALL" || deptFilter !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("ALL");
    setDeptFilter("ALL");
    setPage(1);
    if (searchParams.get("q")) {
      router.replace("/students");
    }
  };

  const openCreateModal = () => {
    setEditingStudent(null);
    setServerErrors(undefined);
    setFormOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setServerErrors(undefined);
    setFormOpen(true);
  };

  const handleSaveStudent = async (payload: StudentPayload) => {
    setSaving(true);
    setServerErrors(undefined);
    try {
      if (editingStudent) {
        await apiFetch(`/api/students/${editingStudent.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        showToast(`Updated ${payload.firstName} ${payload.lastName}`);
      } else {
        await apiFetch("/api/students", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast(`Added ${payload.firstName} ${payload.lastName}`);
      }
      setFormOpen(false);
      invalidateCache("/api/students", "/api/dashboard", "/api/enrollments", "/api/audit-logs");
      await Promise.all([fetchStudents(), refreshActivities()]);
    } catch (err) {
      if (err instanceof ApiClientError && err.details) {
        setServerErrors(err.details);
      }
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to save student",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const name = `${deleteTarget.firstName} ${deleteTarget.lastName}`;
    setSaving(true);
    try {
      await apiFetch(`/api/students/${deleteTarget.id}`, { method: "DELETE" });
      if (viewingStudent?.id === deleteTarget.id) {
        setViewingStudent(null);
      }
      setDeleteTarget(null);
      showToast(`Removed ${name}`, "info");
      invalidateCache("/api/students", "/api/courses", "/api/dashboard", "/api/enrollments", "/api/audit-logs");
      await Promise.all([fetchStudents(), fetchCourses(), refreshActivities()]);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to delete student",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const params = new URLSearchParams({ page: "1", limit: "100" });
      if (query.trim()) params.set("search", query.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (deptFilter !== "ALL") params.set("department", deptFilter);
      const res = await apiFetch<{ data: Student[] }>(
        `/api/students?${params.toString()}`
      );
      exportToCsv(
        "students-export.csv",
        res.data.map((s) => ({
          StudentID: s.studentCode,
          FirstName: s.firstName,
          LastName: s.lastName,
          Email: s.email,
          Department: s.department,
          Cohort: s.cohort,
          GPA: s.gpa.toFixed(2),
          Attendance: `${s.attendanceRate}%`,
          Status: s.status,
        }))
      );
      showToast(`Exported ${res.data.length} student records`);
    } catch {
      showToast("Failed to export CSV", "error");
    }
  };

  const handleEnrollInDrawer = async (studentId: string, courseId: string) => {
    try {
      await apiFetch("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({ studentId, courseId }),
      });
      showToast("Student enrolled in course");
      invalidateCache("/api/students", "/api/courses", "/api/dashboard", "/api/enrollments", "/api/audit-logs");
      await Promise.all([
        loadStudentDetails(studentId),
        fetchStudents(),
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

  const handleUnenrollInDrawer = async (
    enrollmentId: string,
    courseCode: string
  ) => {
    if (!viewingStudent) return;
    try {
      await apiFetch(`/api/enrollments/${enrollmentId}`, { method: "DELETE" });
      showToast(`Removed ${courseCode} from enrollments`, "info");
      invalidateCache("/api/students", "/api/courses", "/api/dashboard", "/api/enrollments", "/api/audit-logs");
      await Promise.all([
        loadStudentDetails(viewingStudent.id),
        fetchStudents(),
        fetchCourses(),
        refreshActivities(),
      ]);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Unable to remove enrollment",
        "error"
      );
    }
  };

  const columns: Column<Student>[] = [
    {
      key: "student",
      header: "Student",
      render: (student) => {
        const fullName = `${student.firstName} ${student.lastName}`;
        return (
          <div className="flex items-center gap-3 min-w-[210px]">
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
      header: "ID",
      render: (student) => (
        <span className="font-mono text-[12.5px] text-[#5c5f62] tabular-nums whitespace-nowrap">
          {student.studentCode}
        </span>
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (student) => (
        <div className="whitespace-nowrap">
          <p className="text-[#1c1d1f]">{student.department}</p>
          <p className="text-[12px] text-[#75787c]">{student.cohort}</p>
        </div>
      ),
    },
    {
      key: "courses",
      header: "Courses",
      render: (student) => {
        const enrolled = (student.enrollments ?? []).filter(
          (e) => e.status !== "DROPPED" && e.course
        );
        if (enrolled.length === 0) {
          return <span className="text-[12.5px] text-[#a1a1aa]">None</span>;
        }
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {enrolled.slice(0, 2).map((enr) => (
              <span
                key={enr.id}
                className="inline-flex items-center rounded-full border border-[#eae8e1] bg-[#faf9f6] px-2.5 py-0.5 text-[11.5px] font-medium text-[#1d6b52] tabular-nums"
              >
                {enr.course?.code}
              </span>
            ))}
            {enrolled.length > 2 && (
              <span className="text-[11.5px] text-[#75787c] tabular-nums">
                +{enrolled.length - 2}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "gpa",
      header: "GPA",
      align: "right",
      render: (student) => (
        <span className="font-medium text-[#1c1d1f] tabular-nums">
          {student.gpa.toFixed(2)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      render: (student) => <StatusBadge label={student.status} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      widthClass: "w-12",
      render: (student) => (
        <DropdownMenu
          ariaLabel={`Actions for ${student.firstName} ${student.lastName}`}
          items={[
            {
              label: "View & Enroll",
              icon: <Eye className="h-4 w-4" />,
              onClick: () => void loadStudentDetails(student.id),
            },
            {
              label: "Edit Details",
              icon: <Pencil className="h-4 w-4" />,
              onClick: () => openEditModal(student),
            },
            {
              label: "Delete Student",
              icon: <Trash2 className="h-4 w-4" />,
              onClick: () => setDeleteTarget(student),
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
        title="Students"
        meta={`${pagination.total} total`}
        description="Manage student profiles, academic status, and course enrollments."
        actions={
          <>
            <Button
              variant="secondary"
              pill
              icon={<Download className="h-4 w-4" />}
              onClick={() => void handleExportCsv()}
              disabled={pagination.total === 0}
            >
              Export CSV
            </Button>
            <Button
              variant="primary"
              pill
              icon={<Plus className="h-4 w-4" />}
              onClick={openCreateModal}
            >
              Add Student
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={query}
          onChange={(val) => {
            setQuery(val);
            setPage(1);
          }}
          placeholder="Search by name, email, or student ID..."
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
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
              { value: "GRADUATED", label: "Graduated" },
            ]}
          />
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {loading && students.length === 0 ? (
        <TableSkeleton rows={8} columns={6} />
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <DataTable
            columns={columns}
            data={students}
            rowKey={(row) => row.id}
            onRowClick={(student) => void loadStudentDetails(student.id)}
            emptyState={
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="No students found"
                description={
                  hasActiveFilters
                    ? "No student records match your current search or filters."
                    : "Add your first student to begin managing enrollments."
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
                      Add Student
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
        <StudentFormModal
          open={formOpen}
          editingStudent={editingStudent}
          saving={saving}
          serverErrors={serverErrors}
          onClose={() => setFormOpen(false)}
          onSubmit={handleSaveStudent}
        />
      )}

      {viewingStudent && (
        <StudentDetailDrawer
          student={viewingStudent}
          courses={courses}
          onClose={() => setViewingStudent(null)}
          onEdit={openEditModal}
          onEnroll={handleEnrollInDrawer}
          onUnenroll={handleUnenrollInDrawer}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        loading={saving}
        title="Delete Student Record"
        description={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.firstName} ${deleteTarget.lastName} (${deleteTarget.studentCode})? This will also remove their user account and course enrollments.`
            : ""
        }
        confirmLabel="Delete Student"
      />
    </AppShell>
  );
}

export default function StudentsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={8} columns={6} />}>
      <StudentsContent />
    </Suspense>
  );
}

"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Plus,
  Download,
  Eye,
  Pencil,
  Trash2,
  Users,
  BookOpen,
  Mail,
  Phone,
  MapPin,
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
import { Input, Select } from "@/components/ui/FormControls";
import { useToast } from "@/components/ui/Toast";
import { useData } from "@/context/DataContext";
import { COHORTS, DEPARTMENTS } from "@/data/seed";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Course, PaginationMeta, Student, StudentStatus } from "@/types";
import { exportToCsv, formatDate } from "@/lib/utils";

const PAGE_SIZE = 8;

interface StudentFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  cohort: string;
  gpa: string;
  attendanceRate: string;
  status: StudentStatus;
  address: string;
  emergencyContact: string;
}

const EMPTY_FORM: StudentFormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  department: DEPARTMENTS[0],
  cohort: COHORTS[3],
  gpa: "3.50",
  attendanceRate: "92",
  status: "ACTIVE",
  address: "",
  emergencyContact: "",
};

function StudentsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const { refreshActivities } = useData();

  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [deptFilter, setDeptFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [selectedCourseToEnroll, setSelectedCourseToEnroll] = useState<string>("");
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (query.trim()) params.set("search", query.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (deptFilter !== "ALL") params.set("department", deptFilter);

      const res = await apiFetch<{
        data: Student[];
        pagination: PaginationMeta;
      }>(`/api/students?${params.toString()}`);
      setStudents(res.data);
      setPagination(res.pagination);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to load students",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [page, query, statusFilter, deptFilter, showToast]);

  const fetchCourses = useCallback(async () => {
    try {
      const res = await apiFetch<{ data: Course[] }>("/api/courses?limit=100");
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
    void fetchStudents();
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
      setForm(EMPTY_FORM);
      setFormErrors({});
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
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setForm({
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      phone: student.phone,
      department: student.department,
      cohort: student.cohort,
      gpa: student.gpa.toFixed(2),
      attendanceRate: String(student.attendanceRate),
      status: student.status,
      address: student.address,
      emergencyContact: student.emergencyContact,
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errs: Record<string, string> = {};
    if (!form.firstName.trim()) errs.firstName = "First name is required.";
    if (!form.lastName.trim()) errs.lastName = "Last name is required.";
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = "Enter a valid institutional email.";
    }
    const gpaNum = Number(form.gpa);
    if (Number.isNaN(gpaNum) || gpaNum < 0 || gpaNum > 4) {
      errs.gpa = "GPA must be between 0.00 and 4.00.";
    }
    const attNum = Number(form.attendanceRate);
    if (Number.isNaN(attNum) || attNum < 0 || attNum > 100) {
      errs.attendanceRate = "Attendance must be 0–100%.";
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim() || "Not provided",
      department: form.department,
      cohort: form.cohort,
      gpa: Number(Number(form.gpa).toFixed(2)),
      attendanceRate: Math.round(Number(form.attendanceRate)),
      status: form.status,
      address: form.address.trim() || "Not provided",
      emergencyContact: form.emergencyContact.trim() || "Not provided",
    };

    setSaving(true);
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
      await Promise.all([fetchStudents(), refreshActivities()]);
    } catch (err) {
      if (err instanceof ApiClientError && err.details) {
        setFormErrors(err.details);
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
      await apiFetch(`/api/students/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (viewingStudent?.id === deleteTarget.id) {
        setViewingStudent(null);
      }
      setDeleteTarget(null);
      showToast(`Removed ${name}`, "info");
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

  const viewingEnrollments = useMemo(() => {
    if (!viewingStudent) return [];
    return (viewingStudent.enrollments ?? []).filter((e) => e.course);
  }, [viewingStudent]);

  const availableCoursesForStudent = useMemo(() => {
    if (!viewingStudent) return [];
    const enrolledCourseIds = new Set(
      (viewingStudent.enrollments ?? [])
        .filter((e) => e.status !== "DROPPED")
        .map((e) => e.courseId)
    );
    return courses.filter(
      (c) =>
        !enrolledCourseIds.has(c.id) &&
        c.status === "OPEN" &&
        (c.enrolledCount ?? 0) < c.capacity
    );
  }, [viewingStudent, courses]);

  useEffect(() => {
    if (availableCoursesForStudent.length > 0) {
      setSelectedCourseToEnroll(availableCoursesForStudent[0].id);
    } else {
      setSelectedCourseToEnroll("");
    }
  }, [availableCoursesForStudent]);

  const handleEnrollInDrawer = async () => {
    if (!viewingStudent || !selectedCourseToEnroll) return;
    try {
      await apiFetch("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({
          studentId: viewingStudent.id,
          courseId: selectedCourseToEnroll,
        }),
      });
      showToast("Student enrolled in course");
      await Promise.all([
        loadStudentDetails(viewingStudent.id),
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
      await apiFetch(`/api/enrollments/${enrollmentId}`, {
        method: "DELETE",
      });
      showToast(`Removed ${courseCode} from enrollments`, "info");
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

      {/* Search & Filters */}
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

      {/* Table */}
      <DataTable
        columns={columns}
        data={students}
        rowKey={(row) => row.id}
        onRowClick={(student) => void loadStudentDetails(student.id)}
        emptyState={
          loading ? (
            <div className="py-14 text-center text-[13.5px] text-[#75787c]">
              Loading student records...
            </div>
          ) : (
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

      {/* Create / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? "Edit Student" : "Add New Student"}
        description={
          editingStudent
            ? `Updating record for ${editingStudent.studentCode}`
            : "Create a new institutional student profile (default password: Student@123)."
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
              form="student-form"
              loading={saving}
            >
              {editingStudent ? "Save Changes" : "Create Student"}
            </Button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSaveStudent} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              required
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              error={formErrors.firstName}
              placeholder="Amara"
            />
            <Input
              label="Last Name"
              required
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              error={formErrors.lastName}
              placeholder="Perera"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Institutional Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={formErrors.email}
              placeholder="name@studentos.edu"
            />
            <Input
              label="Phone Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+94 77 000 0000"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
            />
            <Select
              label="Cohort"
              value={form.cohort}
              onChange={(e) => setForm({ ...form, cohort: e.target.value })}
              options={COHORTS.map((c) => ({ value: c, label: c }))}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as StudentStatus })
              }
              options={[
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
                { value: "GRADUATED", label: "Graduated" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="GPA (0.00 – 4.00)"
              type="number"
              step="0.01"
              min="0"
              max="4"
              value={form.gpa}
              onChange={(e) => setForm({ ...form, gpa: e.target.value })}
              error={formErrors.gpa}
            />
            <Input
              label="Attendance (%)"
              type="number"
              min="0"
              max="100"
              value={form.attendanceRate}
              onChange={(e) =>
                setForm({ ...form, attendanceRate: e.target.value })
              }
              error={formErrors.attendanceRate}
            />
          </div>

          <Input
            label="Residential Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Street, City"
          />

          <Input
            label="Emergency Contact"
            value={form.emergencyContact}
            onChange={(e) =>
              setForm({ ...form, emergencyContact: e.target.value })
            }
            placeholder="Name & phone number"
          />
        </form>
      </Modal>

      {/* Slide-Over Student Detail & Enrollments Drawer */}
      <Modal
        open={Boolean(viewingStudent)}
        onClose={() => setViewingStudent(null)}
        variant="drawer"
        size="lg"
        title={
          viewingStudent
            ? `${viewingStudent.firstName} ${viewingStudent.lastName}`
            : ""
        }
        description={
          viewingStudent
            ? `${viewingStudent.studentCode} · ${viewingStudent.department}`
            : undefined
        }
        footer={
          viewingStudent && (
            <>
              <Button
                variant="secondary"
                icon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => {
                  const target = viewingStudent;
                  setViewingStudent(null);
                  openEditModal(target);
                }}
              >
                Edit Profile
              </Button>
              <Button
                variant="primary"
                onClick={() => setViewingStudent(null)}
              >
                Done
              </Button>
            </>
          )
        }
      >
        {viewingStudent && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar
                  name={`${viewingStudent.firstName} ${viewingStudent.lastName}`}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusBadge label={viewingStudent.status} />
                    <span className="text-[12px] text-[#75787c]">
                      {viewingStudent.cohort}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-[#5c5f62] tabular-nums">
                    GPA{" "}
                    <strong className="font-semibold text-[#1c1d1f]">
                      {viewingStudent.gpa.toFixed(2)}
                    </strong>
                    {" · "}
                    Attendance{" "}
                    <strong className="font-semibold text-[#1c1d1f]">
                      {viewingStudent.attendanceRate}%
                    </strong>
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0 hidden sm:block">
                <span className="block text-[11.5px] text-[#75787c]">
                  Enrolled
                </span>
                <span className="text-[13px] font-medium text-[#1c1d1f] tabular-nums">
                  {formatDate(viewingStudent.enrolledAt)}
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-[13.5px] font-medium text-[#1c1d1f] mb-3">
                Contact Information
              </h3>
              <dl className="divide-y divide-[#f0eee8] rounded-2xl border border-[#eae8e1] bg-white">
                <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <Mail className="h-4 w-4 text-[#75787c] shrink-0" />
                  <dt className="w-28 text-[#75787c] shrink-0">Email</dt>
                  <dd className="text-[#1c1d1f] truncate">
                    {viewingStudent.email}
                  </dd>
                </div>
                <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <Phone className="h-4 w-4 text-[#75787c] shrink-0" />
                  <dt className="w-28 text-[#75787c] shrink-0">Phone</dt>
                  <dd className="text-[#1c1d1f] tabular-nums">
                    {viewingStudent.phone}
                  </dd>
                </div>
                <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <MapPin className="h-4 w-4 text-[#75787c] shrink-0" />
                  <dt className="w-28 text-[#75787c] shrink-0">Address</dt>
                  <dd className="text-[#1c1d1f]">{viewingStudent.address}</dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="text-[13.5px] font-medium text-[#1c1d1f] mb-2.5">
                Enroll in Course
              </h3>
              {availableCoursesForStudent.length > 0 ? (
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    aria-label="Select course to enroll"
                    value={selectedCourseToEnroll}
                    onChange={(e) => setSelectedCourseToEnroll(e.target.value)}
                    className="h-10 flex-1 rounded-xl border border-[#eae8e1] bg-[#fcfcfa] px-3 text-[13px] text-[#1c1d1f] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]"
                  >
                    {availableCoursesForStudent.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.title} ({c.enrolledCount ?? 0}/{c.capacity})
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="primary"
                    icon={<Plus className="h-4 w-4" />}
                    onClick={() => void handleEnrollInDrawer()}
                  >
                    Enroll
                  </Button>
                </div>
              ) : (
                <p className="rounded-xl border border-[#efede7] bg-[#faf9f6] px-3.5 py-2.5 text-[12.5px] text-[#75787c]">
                  Student is already enrolled in all available open courses.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-[13.5px] font-medium text-[#1c1d1f]">
                  Enrolled Courses ({viewingEnrollments.length})
                </h3>
              </div>
              {viewingEnrollments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d8d5cc] py-8 text-center">
                  <BookOpen className="mx-auto h-5 w-5 text-[#a1a1aa]" />
                  <p className="mt-2 text-[13px] text-[#75787c]">
                    Not enrolled in any courses yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#f0eee8] rounded-2xl border border-[#eae8e1] bg-white">
                  {viewingEnrollments.map((enrollment) => {
                    const course = enrollment.course;
                    if (!course) return null;
                    return (
                      <div
                        key={enrollment.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[12px] font-medium text-[#1d6b52]">
                              {course.code}
                            </span>
                            <span className="text-[13.5px] font-medium text-[#1c1d1f] truncate">
                              {course.title}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[12px] text-[#75787c]">
                            {course.instructor} · {course.credits} credits
                            {enrollment.grade
                              ? ` · Grade ${enrollment.grade}`
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge label={enrollment.status} />
                          <button
                            type="button"
                            onClick={() =>
                              void handleUnenrollInDrawer(
                                enrollment.id,
                                course.code
                              )
                            }
                            title="Unenroll student"
                            aria-label={`Unenroll from ${course.code}`}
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

      {/* Delete Confirmation */}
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
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f3ef] text-[13.5px] text-[#75787c]">
          Loading students...
        </div>
      }
    >
      <StudentsContent />
    </Suspense>
  );
}

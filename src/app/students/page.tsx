"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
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
import { Student, StudentStatus } from "@/types";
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
  const {
    students,
    courses,
    addStudent,
    updateStudent,
    deleteStudent,
    enrollStudent,
    unenrollStudent,
    getStudentEnrollments,
    getCourseEnrollmentCount,
  } = useData();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [deptFilter, setDeptFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [viewingStudentId, setViewingStudentId] = useState<string | null>(null);
  const [selectedCourseToEnroll, setSelectedCourseToEnroll] = useState<string>("");
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  useEffect(() => {
    const qParam = searchParams.get("q");
    if (qParam !== null) {
      setQuery(qParam);
      setPage(1);
    }
    const viewParam = searchParams.get("view");
    if (viewParam) {
      setViewingStudentId(viewParam);
    }
    if (searchParams.get("action") === "new") {
      setEditingStudent(null);
      setForm(EMPTY_FORM);
      setFormErrors({});
      setFormOpen(true);
    }
  }, [searchParams]);

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      const matchesQuery =
        !q ||
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "ALL" || s.status === statusFilter;
      const matchesDept = deptFilter === "ALL" || s.department === deptFilter;
      return matchesQuery && matchesStatus && matchesDept;
    });
  }, [students, query, statusFilter, deptFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedStudents = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, safePage]);

  const viewingStudent = useMemo(
    () => students.find((s) => s.id === viewingStudentId) ?? null,
    [students, viewingStudentId]
  );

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

  const handleSaveStudent = (e: React.FormEvent) => {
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

    if (editingStudent) {
      updateStudent(editingStudent.id, payload);
      showToast(`Updated ${payload.firstName} ${payload.lastName}`);
    } else {
      addStudent(payload);
      showToast(`Added ${payload.firstName} ${payload.lastName}`);
    }
    setFormOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const name = `${deleteTarget.firstName} ${deleteTarget.lastName}`;
    deleteStudent(deleteTarget.id);
    if (viewingStudentId === deleteTarget.id) {
      setViewingStudentId(null);
    }
    setDeleteTarget(null);
    showToast(`Removed ${name}`, "info");
  };

  const handleExportCsv = () => {
    exportToCsv(
      "students-export.csv",
      filteredStudents.map((s) => ({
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
    showToast(`Exported ${filteredStudents.length} student records`);
  };

  const viewingEnrollments = useMemo(() => {
    if (!viewingStudent) return [];
    return getStudentEnrollments(viewingStudent.id)
      .map((enr) => ({
        enrollment: enr,
        course: courses.find((c) => c.id === enr.courseId),
      }))
      .filter((item) => item.course !== undefined);
  }, [viewingStudent, getStudentEnrollments, courses]);

  const availableCoursesForStudent = useMemo(() => {
    if (!viewingStudent) return [];
    const enrolledCourseIds = new Set(
      getStudentEnrollments(viewingStudent.id)
        .filter((e) => e.status !== "DROPPED")
        .map((e) => e.courseId)
    );
    return courses.filter(
      (c) =>
        !enrolledCourseIds.has(c.id) &&
        c.status !== "ARCHIVED" &&
        c.status !== "DRAFT" &&
        getCourseEnrollmentCount(c.id) < c.capacity
    );
  }, [viewingStudent, getStudentEnrollments, courses, getCourseEnrollmentCount]);

  useEffect(() => {
    if (availableCoursesForStudent.length > 0) {
      setSelectedCourseToEnroll(availableCoursesForStudent[0].id);
    } else {
      setSelectedCourseToEnroll("");
    }
  }, [availableCoursesForStudent]);

  const handleEnrollInDrawer = () => {
    if (!viewingStudent || !selectedCourseToEnroll) return;
    const res = enrollStudent(viewingStudent.id, selectedCourseToEnroll);
    if (!res.ok) {
      showToast(res.error ?? "Unable to enroll student", "error");
      return;
    }
    showToast("Student enrolled in course");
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
              <p className="font-medium text-[#18181b] truncate">{fullName}</p>
              <p className="text-[12px] text-[#71717a] truncate">{student.email}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: "code",
      header: "ID",
      render: (student) => (
        <span className="font-mono text-[12.5px] text-[#52525b] tabular-nums whitespace-nowrap">
          {student.studentCode}
        </span>
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (student) => (
        <div className="whitespace-nowrap">
          <p className="text-[#18181b]">{student.department}</p>
          <p className="text-[12px] text-[#71717a]">{student.cohort}</p>
        </div>
      ),
    },
    {
      key: "courses",
      header: "Courses",
      render: (student) => {
        const enrolled = getStudentEnrollments(student.id).filter(
          (e) => e.status !== "DROPPED"
        );
        if (enrolled.length === 0) {
          return <span className="text-[12.5px] text-[#a1a1aa]">None</span>;
        }
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {enrolled.slice(0, 2).map((enr) => {
              const crs = courses.find((c) => c.id === enr.courseId);
              if (!crs) return null;
              return (
                <span
                  key={enr.id}
                  className="inline-flex items-center rounded-full border border-[#eae8e1] bg-[#faf9f6] px-2.5 py-0.5 text-[11.5px] font-medium text-[#1d6b52] tabular-nums"
                >
                  {crs.code}
                </span>
              );
            })}
            {enrolled.length > 2 && (
              <span className="text-[11.5px] text-[#71717a] tabular-nums">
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
        <span className="font-medium text-[#18181b] tabular-nums">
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
              onClick: () => setViewingStudentId(student.id),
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
        meta={`${students.length} total`}
        description="Manage student profiles, academic status, and course enrollments."
        actions={
          <>
            <Button
              variant="secondary"
              pill
              icon={<Download className="h-4 w-4" />}
              onClick={handleExportCsv}
              disabled={filteredStudents.length === 0}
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
        data={paginatedStudents}
        rowKey={(row) => row.id}
        onRowClick={(student) => setViewingStudentId(student.id)}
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

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filteredStudents.length}
        pageSize={PAGE_SIZE}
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
            : "Create a new institutional student profile."
        }
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="student-form">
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
        onClose={() => setViewingStudentId(null)}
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
                  setViewingStudentId(null);
                  openEditModal(target);
                }}
              >
                Edit Profile
              </Button>
              <Button
                variant="primary"
                onClick={() => setViewingStudentId(null)}
              >
                Done
              </Button>
            </>
          )
        }
      >
        {viewingStudent && (
          <div className="space-y-6">
            {/* Summary Strip */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar
                  name={`${viewingStudent.firstName} ${viewingStudent.lastName}`}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusBadge label={viewingStudent.status} />
                    <span className="text-[12px] text-[#71717a]">
                      {viewingStudent.cohort}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-[#52525b] tabular-nums">
                    GPA <strong className="font-semibold text-[#18181b]">{viewingStudent.gpa.toFixed(2)}</strong>
                    {" · "}
                    Attendance{" "}
                    <strong className="font-semibold text-[#18181b]">
                      {viewingStudent.attendanceRate}%
                    </strong>
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0 hidden sm:block">
                <span className="block text-[11.5px] text-[#71717a]">Enrolled</span>
                <span className="text-[13px] font-medium text-[#18181b] tabular-nums">
                  {formatDate(viewingStudent.enrolledAt)}
                </span>
              </div>
            </div>

            {/* Contact Details */}
            <div>
              <h3 className="text-[13.5px] font-medium text-[#18181b] mb-3">
                Contact Information
              </h3>
              <dl className="divide-y divide-[#f0eee8] rounded-2xl border border-[#eae8e1] bg-white">
                <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <Mail className="h-4 w-4 text-[#71717a] shrink-0" />
                  <dt className="w-28 text-[#71717a] shrink-0">Email</dt>
                  <dd className="text-[#18181b] truncate">{viewingStudent.email}</dd>
                </div>
                <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <Phone className="h-4 w-4 text-[#71717a] shrink-0" />
                  <dt className="w-28 text-[#71717a] shrink-0">Phone</dt>
                  <dd className="text-[#18181b] tabular-nums">
                    {viewingStudent.phone}
                  </dd>
                </div>
                <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <MapPin className="h-4 w-4 text-[#71717a] shrink-0" />
                  <dt className="w-28 text-[#71717a] shrink-0">Address</dt>
                  <dd className="text-[#18181b]">{viewingStudent.address}</dd>
                </div>
              </dl>
            </div>

            {/* Enroll in New Course */}
            <div>
              <h3 className="text-[13.5px] font-medium text-[#18181b] mb-2.5">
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
                        {c.code} — {c.title} ({getCourseEnrollmentCount(c.id)}/{c.capacity})
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="primary"
                    icon={<Plus className="h-4 w-4" />}
                    onClick={handleEnrollInDrawer}
                  >
                    Enroll
                  </Button>
                </div>
              ) : (
                <p className="rounded-lg border border-[#efefe9] bg-[#fafaf8] px-3.5 py-2.5 text-[12.5px] text-[#71717a]">
                  Student is already enrolled in all available open courses.
                </p>
              )}
            </div>

            {/* Enrolled Courses List */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-[13.5px] font-medium text-[#18181b]">
                  Enrolled Courses ({viewingEnrollments.length})
                </h3>
              </div>
              {viewingEnrollments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d4d4cc] py-8 text-center">
                  <BookOpen className="mx-auto h-5 w-5 text-[#a1a1aa]" />
                  <p className="mt-2 text-[13px] text-[#71717a]">
                    Not enrolled in any courses yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#f0eee8] rounded-2xl border border-[#eae8e1] bg-white">
                  {viewingEnrollments.map(({ enrollment, course }) => {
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
                            <span className="text-[13.5px] font-medium text-[#18181b] truncate">
                              {course.title}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[12px] text-[#71717a]">
                            {course.instructor} · {course.credits} credits
                            {enrollment.grade ? ` · Grade ${enrollment.grade}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge label={enrollment.status} />
                          <button
                            type="button"
                            onClick={() => {
                              unenrollStudent(enrollment.id);
                              showToast(
                                `Removed ${course.code} from enrollments`,
                                "info"
                              );
                            }}
                            title="Unenroll student"
                            aria-label={`Unenroll from ${course.code}`}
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

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Student Record"
        description={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.firstName} ${deleteTarget.lastName} (${deleteTarget.studentCode})? This will also remove their course enrollments.`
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

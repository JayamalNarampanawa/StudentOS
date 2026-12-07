"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { COHORTS, DEPARTMENTS } from "@/data/seed";
import { Student, StudentStatus } from "@/types";

export interface StudentPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  cohort: string;
  gpa: number;
  attendanceRate: number;
  status: StudentStatus;
  address: string;
  emergencyContact: string;
}

interface StudentFormModalProps {
  open: boolean;
  editingStudent: Student | null;
  saving: boolean;
  serverErrors?: Record<string, string>;
  onClose: () => void;
  onSubmit: (payload: StudentPayload) => Promise<void>;
}

interface FormState {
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

const EMPTY_FORM: FormState = {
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

export function StudentFormModal({
  open,
  editingStudent,
  saving,
  serverErrors,
  onClose,
  onSubmit,
}: StudentFormModalProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (editingStudent) {
      setForm({
        firstName: editingStudent.firstName,
        lastName: editingStudent.lastName,
        email: editingStudent.email,
        phone: editingStudent.phone,
        department: editingStudent.department,
        cohort: editingStudent.cohort,
        gpa: editingStudent.gpa.toFixed(2),
        attendanceRate: String(editingStudent.attendanceRate),
        status: editingStudent.status,
        address: editingStudent.address,
        emergencyContact: editingStudent.emergencyContact,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [open, editingStudent]);

  useEffect(() => {
    if (serverErrors) {
      setErrors(serverErrors);
    }
  }, [serverErrors]);

  const validate = () => {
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
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit({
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
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingStudent ? "Edit Student" : "Add New Student"}
      description={
        editingStudent
          ? `Updating record for ${editingStudent.studentCode}`
          : "Create a new institutional student profile (default password: Student@123)."
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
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
      <form id="student-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="First Name"
            required
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            error={errors.firstName}
            placeholder="Amara"
          />
          <Input
            label="Last Name"
            required
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            error={errors.lastName}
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
            error={errors.email}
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
            error={errors.gpa}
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
            error={errors.attendanceRate}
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
  );
}

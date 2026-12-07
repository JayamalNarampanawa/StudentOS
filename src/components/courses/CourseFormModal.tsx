"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { DEPARTMENTS } from "@/data/seed";
import { Course, CourseStatus } from "@/types";

export interface CoursePayload {
  code: string;
  title: string;
  department: string;
  instructor: string;
  credits: number;
  capacity: number;
  schedule: string;
  semester: string;
  status: CourseStatus;
  description: string;
}

interface CourseFormModalProps {
  open: boolean;
  editingCourse: Course | null;
  saving: boolean;
  serverErrors?: Record<string, string>;
  onClose: () => void;
  onSubmit: (payload: CoursePayload) => Promise<void>;
}

interface FormState {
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

const EMPTY_FORM: FormState = {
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

export function CourseFormModal({
  open,
  editingCourse,
  saving,
  serverErrors,
  onClose,
  onSubmit,
}: CourseFormModalProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (editingCourse) {
      setForm({
        code: editingCourse.code,
        title: editingCourse.title,
        department: editingCourse.department,
        instructor: editingCourse.instructor,
        credits: String(editingCourse.credits),
        capacity: String(editingCourse.capacity),
        schedule: editingCourse.schedule,
        semester: editingCourse.semester,
        status: editingCourse.status === "FULL" ? "OPEN" : editingCourse.status,
        description: editingCourse.description,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [open, editingCourse]);

  useEffect(() => {
    if (serverErrors) setErrors(serverErrors);
  }, [serverErrors]);

  const validate = () => {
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
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit({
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
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCourse ? "Edit Course" : "Create New Course"}
      description={
        editingCourse
          ? `Updating ${editingCourse.code}`
          : "Configure course details, schedule, and seat capacity."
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
            form="course-form"
            loading={saving}
          >
            {editingCourse ? "Save Changes" : "Create Course"}
          </Button>
        </>
      }
    >
      <form id="course-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Course Code"
            required
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            error={errors.code}
            placeholder="CS-204"
          />
          <div className="sm:col-span-2">
            <Input
              label="Course Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              error={errors.title}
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
            error={errors.instructor}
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
            error={errors.credits}
          />
          <Input
            label="Seat Capacity"
            type="number"
            min="1"
            max="500"
            value={form.capacity}
            onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            error={errors.capacity}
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
  );
}

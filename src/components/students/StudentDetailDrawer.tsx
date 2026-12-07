"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, Mail, MapPin, Pencil, Phone, Plus, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Course, Student } from "@/types";
import { formatDate } from "@/lib/utils";

interface StudentDetailDrawerProps {
  student: Student | null;
  courses: Course[];
  onClose: () => void;
  onEdit: (student: Student) => void;
  onEnroll: (studentId: string, courseId: string) => Promise<void>;
  onUnenroll: (enrollmentId: string, courseCode: string) => Promise<void>;
}

export function StudentDetailDrawer({
  student,
  courses,
  onClose,
  onEdit,
  onEnroll,
  onUnenroll,
}: StudentDetailDrawerProps) {
  const [selectedCourseId, setSelectedCourseId] = useState("");

  const enrollments = useMemo(() => {
    if (!student) return [];
    return (student.enrollments ?? []).filter((e) => e.course);
  }, [student]);

  const availableCourses = useMemo(() => {
    if (!student) return [];
    const enrolledIds = new Set(
      (student.enrollments ?? [])
        .filter((e) => e.status !== "DROPPED")
        .map((e) => e.courseId)
    );
    return courses.filter(
      (c) =>
        !enrolledIds.has(c.id) &&
        c.status === "OPEN" &&
        (c.enrolledCount ?? 0) < c.capacity
    );
  }, [student, courses]);

  useEffect(() => {
    setSelectedCourseId(availableCourses[0]?.id ?? "");
  }, [availableCourses]);

  return (
    <Modal
      open={Boolean(student)}
      onClose={onClose}
      variant="drawer"
      size="lg"
      title={student ? `${student.firstName} ${student.lastName}` : ""}
      description={
        student ? `${student.studentCode} · ${student.department}` : undefined
      }
      footer={
        student && (
          <>
            <Button
              variant="secondary"
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => {
                onClose();
                onEdit(student);
              }}
            >
              Edit Profile
            </Button>
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          </>
        )
      }
    >
      {student && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <Avatar
                name={`${student.firstName} ${student.lastName}`}
                size="lg"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <StatusBadge label={student.status} />
                  <span className="text-[12px] text-[#75787c]">
                    {student.cohort}
                  </span>
                </div>
                <p className="mt-1.5 text-[12.5px] text-[#5c5f62] tabular-nums">
                  GPA{" "}
                  <strong className="font-semibold text-[#1c1d1f]">
                    {student.gpa.toFixed(2)}
                  </strong>
                  {" · "}
                  Attendance{" "}
                  <strong className="font-semibold text-[#1c1d1f]">
                    {student.attendanceRate}%
                  </strong>
                </p>
              </div>
            </div>
            <div className="text-right shrink-0 hidden sm:block">
              <span className="block text-[11.5px] text-[#75787c]">
                Enrolled
              </span>
              <span className="text-[13px] font-medium text-[#1c1d1f] tabular-nums">
                {formatDate(student.enrolledAt)}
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
                <dd className="text-[#1c1d1f] truncate">{student.email}</dd>
              </div>
              <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                <Phone className="h-4 w-4 text-[#75787c] shrink-0" />
                <dt className="w-28 text-[#75787c] shrink-0">Phone</dt>
                <dd className="text-[#1c1d1f] tabular-nums">{student.phone}</dd>
              </div>
              <div className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                <MapPin className="h-4 w-4 text-[#75787c] shrink-0" />
                <dt className="w-28 text-[#75787c] shrink-0">Address</dt>
                <dd className="text-[#1c1d1f]">{student.address}</dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="text-[13.5px] font-medium text-[#1c1d1f] mb-2.5">
              Enroll in Course
            </h3>
            {availableCourses.length > 0 ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Select course to enroll"
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="h-10 flex-1 rounded-xl border border-[#eae8e1] bg-[#fcfcfa] px-3 text-[13px] text-[#1c1d1f] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]"
                >
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title} ({c.enrolledCount ?? 0}/{c.capacity})
                    </option>
                  ))}
                </select>
                <Button
                  variant="primary"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() =>
                    selectedCourseId && void onEnroll(student.id, selectedCourseId)
                  }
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
            <h3 className="text-[13.5px] font-medium text-[#1c1d1f] mb-2.5">
              Enrolled Courses ({enrollments.length})
            </h3>
            {enrollments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#d8d5cc] py-8 text-center">
                <BookOpen className="mx-auto h-5 w-5 text-[#a1a1aa]" />
                <p className="mt-2 text-[13px] text-[#75787c]">
                  Not enrolled in any courses yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#f0eee8] rounded-2xl border border-[#eae8e1] bg-white">
                {enrollments.map((enrollment) => {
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
                          {enrollment.grade ? ` · Grade ${enrollment.grade}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge label={enrollment.status} />
                        <button
                          type="button"
                          onClick={() =>
                            void onUnenroll(enrollment.id, course.code)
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
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Clock, Pencil, UserPlus, Users, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Course, Student } from "@/types";

interface CourseRosterDrawerProps {
  course: Course | null;
  activeStudents: Student[];
  onClose: () => void;
  onEdit: (course: Course) => void;
  onEnroll: (studentId: string, courseId: string) => Promise<void>;
  onRemove: (enrollmentId: string, studentName: string) => Promise<void>;
}

export function CourseRosterDrawer({
  course,
  activeStudents,
  onClose,
  onEdit,
  onEnroll,
  onRemove,
}: CourseRosterDrawerProps) {
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const rosterItems = useMemo(() => {
    if (!course) return [];
    return (course.enrollments ?? []).filter((e) => e.student);
  }, [course]);

  const eligibleStudents = useMemo(() => {
    if (!course) return [];
    const enrolledIds = new Set(
      (course.enrollments ?? [])
        .filter((e) => e.status !== "DROPPED")
        .map((e) => e.studentId)
    );
    return activeStudents.filter((s) => !enrolledIds.has(s.id));
  }, [course, activeStudents]);

  useEffect(() => {
    setSelectedStudentId(eligibleStudents[0]?.id ?? "");
  }, [eligibleStudents]);

  const enrolledCount = course
    ? (course.enrollments ?? []).filter((e) => e.status === "ENROLLED").length
    : 0;

  return (
    <Modal
      open={Boolean(course)}
      onClose={onClose}
      variant="drawer"
      size="lg"
      title={course ? `${course.code} · ${course.title}` : ""}
      description={
        course ? `${course.department} · ${course.instructor}` : undefined
      }
      footer={
        course && (
          <>
            <Button
              variant="secondary"
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => {
                onClose();
                onEdit(course);
              }}
            >
              Edit Course
            </Button>
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          </>
        )
      }
    >
      {course && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge
                label={
                  course.status === "OPEN" && enrolledCount >= course.capacity
                    ? "FULL"
                    : course.status
                }
              />
              <span className="text-[12.5px] font-medium text-[#1c1d1f] tabular-nums">
                {enrolledCount} / {course.capacity} seats filled
              </span>
            </div>
            <p className="text-[13px] text-[#5c5f62] leading-5">
              {course.description}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-[12px] text-[#75787c]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {course.schedule}
              </span>
              <span>
                {course.semester} · {course.credits} credits
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-[13.5px] font-medium text-[#1c1d1f] mb-2.5">
              Enroll Student
            </h3>
            {course.status === "DRAFT" || course.status === "ARCHIVED" ? (
              <p className="rounded-xl border border-[#efede7] bg-[#faf9f6] px-3.5 py-2.5 text-[12.5px] text-[#75787c]">
                Set course status to Open before enrolling students.
              </p>
            ) : enrolledCount >= course.capacity ? (
              <p className="rounded-xl border border-[#f5dfa3] bg-[#fffbeb] px-3.5 py-2.5 text-[12.5px] text-[#92400e]">
                This course has reached maximum capacity. Increase capacity to
                enroll more students.
              </p>
            ) : eligibleStudents.length > 0 ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Select student to enroll"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="h-10 flex-1 rounded-xl border border-[#eae8e1] bg-[#fcfcfa] px-3 text-[13px] text-[#1c1d1f] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]"
                >
                  {eligibleStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} ({s.studentCode}) —{" "}
                      {s.department}
                    </option>
                  ))}
                </select>
                <Button
                  variant="primary"
                  icon={<UserPlus className="h-4 w-4" />}
                  onClick={() =>
                    selectedStudentId &&
                    void onEnroll(selectedStudentId, course.id)
                  }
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
                          onClick={() => void onRemove(enrollment.id, fullName)}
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
  );
}

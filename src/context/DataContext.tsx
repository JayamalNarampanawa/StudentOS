"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ActivityItem, Course, Enrollment, EnrollmentStatus, Student } from "@/types";
import {
  INITIAL_ACTIVITIES,
  INITIAL_COURSES,
  INITIAL_ENROLLMENTS,
  INITIAL_STUDENTS,
} from "@/data/seed";

interface DataStoreState {
  students: Student[];
  courses: Course[];
  enrollments: Enrollment[];
  activities: ActivityItem[];
}

interface DataContextValue extends DataStoreState {
  addStudent: (input: Omit<Student, "id" | "studentCode" | "enrolledAt">) => Student;
  updateStudent: (id: string, patch: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  addCourse: (input: Omit<Course, "id">) => Course;
  updateCourse: (id: string, patch: Partial<Course>) => void;
  deleteCourse: (id: string) => void;
  enrollStudent: (studentId: string, courseId: string) => { ok: boolean; error?: string };
  unenrollStudent: (enrollmentId: string) => void;
  updateEnrollmentStatus: (enrollmentId: string, status: EnrollmentStatus) => void;
  getCourseEnrollmentCount: (courseId: string) => number;
  getStudentEnrollments: (studentId: string) => Enrollment[];
  getCourseEnrollments: (courseId: string) => Enrollment[];
  resetDemoData: () => void;
}

const STORAGE_KEY = "studentos_data_v1";

const DEFAULT_STATE: DataStoreState = {
  students: INITIAL_STUDENTS,
  courses: INITIAL_COURSES,
  enrollments: INITIAL_ENROLLMENTS,
  activities: INITIAL_ACTIVITIES,
};

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DataStoreState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DataStoreState;
        if (
          Array.isArray(parsed.students) &&
          Array.isArray(parsed.courses) &&
          Array.isArray(parsed.enrollments)
        ) {
          setState({
            students: parsed.students,
            courses: parsed.courses,
            enrollments: parsed.enrollments,
            activities: Array.isArray(parsed.activities)
              ? parsed.activities
              : INITIAL_ACTIVITIES,
          });
        }
      }
    } catch {
      // Fallback to default seed data
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const makeActivity = (
    action: string,
    subject: string,
    category: ActivityItem["category"]
  ): ActivityItem => ({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    subject,
    timestamp: "Just now",
    category,
  });

  const addStudent = useCallback(
    (input: Omit<Student, "id" | "studentCode" | "enrolledAt">): Student => {
      const nextNum = state.students.length + 1;
      const padded = String(nextNum).padStart(3, "0");
      const newStudent: Student = {
        ...input,
        id: `stu-${Date.now()}`,
        studentCode: `STU-2026-${padded}`,
        enrolledAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        students: [newStudent, ...prev.students],
        activities: [
          makeActivity(
            "Added student",
            `${newStudent.firstName} ${newStudent.lastName} (${newStudent.studentCode})`,
            "student"
          ),
          ...prev.activities.slice(0, 14),
        ],
      }));
      return newStudent;
    },
    [state.students.length]
  );

  const updateStudent = useCallback((id: string, patch: Partial<Student>) => {
    setState((prev) => {
      const target = prev.students.find((s) => s.id === id);
      return {
        ...prev,
        students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        activities: target
          ? [
              makeActivity(
                "Updated student",
                `${patch.firstName ?? target.firstName} ${
                  patch.lastName ?? target.lastName
                }`,
                "student"
              ),
              ...prev.activities.slice(0, 14),
            ]
          : prev.activities,
      };
    });
  }, []);

  const deleteStudent = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.students.find((s) => s.id === id);
      return {
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        enrollments: prev.enrollments.filter((e) => e.studentId !== id),
        activities: target
          ? [
              makeActivity(
                "Removed student",
                `${target.firstName} ${target.lastName}`,
                "student"
              ),
              ...prev.activities.slice(0, 14),
            ]
          : prev.activities,
      };
    });
  }, []);

  const addCourse = useCallback((input: Omit<Course, "id">): Course => {
    const newCourse: Course = {
      ...input,
      id: `crs-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      courses: [newCourse, ...prev.courses],
      activities: [
        makeActivity("Created course", `${newCourse.code} ${newCourse.title}`, "course"),
        ...prev.activities.slice(0, 14),
      ],
    }));
    return newCourse;
  }, []);

  const updateCourse = useCallback((id: string, patch: Partial<Course>) => {
    setState((prev) => {
      const target = prev.courses.find((c) => c.id === id);
      return {
        ...prev,
        courses: prev.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        activities: target
          ? [
              makeActivity(
                "Updated course",
                `${patch.code ?? target.code} ${patch.title ?? target.title}`,
                "course"
              ),
              ...prev.activities.slice(0, 14),
            ]
          : prev.activities,
      };
    });
  }, []);

  const deleteCourse = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.courses.find((c) => c.id === id);
      return {
        ...prev,
        courses: prev.courses.filter((c) => c.id !== id),
        enrollments: prev.enrollments.filter((e) => e.courseId !== id),
        activities: target
          ? [
              makeActivity("Deleted course", `${target.code} ${target.title}`, "course"),
              ...prev.activities.slice(0, 14),
            ]
          : prev.activities,
      };
    });
  }, []);

  const enrollStudent = useCallback(
    (studentId: string, courseId: string): { ok: boolean; error?: string } => {
      const student = state.students.find((s) => s.id === studentId);
      const course = state.courses.find((c) => c.id === courseId);
      if (!student || !course) {
        return { ok: false, error: "Student or course not found." };
      }
      const already = state.enrollments.some(
        (e) => e.studentId === studentId && e.courseId === courseId && e.status !== "DROPPED"
      );
      if (already) {
        return { ok: false, error: "Student is already enrolled in this course." };
      }
      const activeCount = state.enrollments.filter(
        (e) => e.courseId === courseId && e.status === "ENROLLED"
      ).length;
      if (activeCount >= course.capacity) {
        return { ok: false, error: "Course has reached maximum seat capacity." };
      }

      const newEnrollment: Enrollment = {
        id: `enr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        studentId,
        courseId,
        enrolledAt: new Date().toISOString().slice(0, 10),
        status: "ENROLLED",
        progress: 0,
      };

      setState((prev) => ({
        ...prev,
        enrollments: [newEnrollment, ...prev.enrollments],
        activities: [
          makeActivity(
            "Enrolled",
            `${student.firstName} ${student.lastName} in ${course.code}`,
            "enrollment"
          ),
          ...prev.activities.slice(0, 14),
        ],
      }));

      return { ok: true };
    },
    [state.courses, state.enrollments, state.students]
  );

  const unenrollStudent = useCallback((enrollmentId: string) => {
    setState((prev) => {
      const target = prev.enrollments.find((e) => e.id === enrollmentId);
      const student = target
        ? prev.students.find((s) => s.id === target.studentId)
        : undefined;
      const course = target
        ? prev.courses.find((c) => c.id === target.courseId)
        : undefined;
      return {
        ...prev,
        enrollments: prev.enrollments.filter((e) => e.id !== enrollmentId),
        activities:
          student && course
            ? [
                makeActivity(
                  "Unenrolled",
                  `${student.firstName} ${student.lastName} from ${course.code}`,
                  "enrollment"
                ),
                ...prev.activities.slice(0, 14),
              ]
            : prev.activities,
      };
    });
  }, []);

  const updateEnrollmentStatus = useCallback(
    (enrollmentId: string, status: EnrollmentStatus) => {
      setState((prev) => ({
        ...prev,
        enrollments: prev.enrollments.map((e) =>
          e.id === enrollmentId
            ? {
                ...e,
                status,
                progress: status === "COMPLETED" ? 100 : e.progress,
              }
            : e
        ),
      }));
    },
    []
  );

  const getCourseEnrollmentCount = useCallback(
    (courseId: string) =>
      state.enrollments.filter(
        (e) => e.courseId === courseId && e.status === "ENROLLED"
      ).length,
    [state.enrollments]
  );

  const getStudentEnrollments = useCallback(
    (studentId: string) =>
      state.enrollments.filter((e) => e.studentId === studentId),
    [state.enrollments]
  );

  const getCourseEnrollments = useCallback(
    (courseId: string) =>
      state.enrollments.filter((e) => e.courseId === courseId),
    [state.enrollments]
  );

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_STATE);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <DataContext.Provider
      value={{
        ...state,
        addStudent,
        updateStudent,
        deleteStudent,
        addCourse,
        updateCourse,
        deleteCourse,
        enrollStudent,
        unenrollStudent,
        updateEnrollmentStatus,
        getCourseEnrollmentCount,
        getStudentEnrollments,
        getCourseEnrollments,
        resetDemoData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error("useData must be used within a DataProvider");
  }
  return ctx;
}

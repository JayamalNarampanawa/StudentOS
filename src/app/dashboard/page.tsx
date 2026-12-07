"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  BookOpen,
  ClipboardCheck,
  TrendingUp,
  ArrowRight,
  Plus,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { DataTable, Column } from "@/components/ui/DataTable";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { EnrollmentTrendChart } from "@/components/dashboard/EnrollmentTrendChart";
import { useData } from "@/context/DataContext";
import { DEPARTMENTS } from "@/data/seed";
import { Student } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const { students, courses, enrollments, getStudentEnrollments } = useData();

  const metrics = useMemo(() => {
    const activeStudents = students.filter((s) => s.status === "ACTIVE").length;
    const openCourses = courses.filter((c) => c.status === "OPEN").length;
    const totalSeats = courses
      .filter((c) => c.status !== "ARCHIVED" && c.status !== "DRAFT")
      .reduce((acc, c) => acc + c.capacity, 0);
    const activeEnrollments = enrollments.filter(
      (e) => e.status === "ENROLLED"
    ).length;
    const avgAttendance =
      students.length > 0
        ? Math.round(
            students.reduce((acc, s) => acc + s.attendanceRate, 0) / students.length
          )
        : 0;
    const avgGpa =
      students.length > 0
        ? (students.reduce((acc, s) => acc + s.gpa, 0) / students.length).toFixed(2)
        : "0.00";

    return {
      totalStudents: students.length,
      activeStudents,
      openCourses,
      totalCourses: courses.length,
      totalSeats,
      activeEnrollments,
      avgAttendance,
      avgGpa,
    };
  }, [students, courses, enrollments]);

  const departmentBreakdown = useMemo(() => {
    return DEPARTMENTS.map((dept) => {
      const count = students.filter((s) => s.department === dept).length;
      const pct =
        students.length > 0 ? Math.round((count / students.length) * 100) : 0;
      const deptCourses = courses.filter((c) => c.department === dept).length;
      return {
        department: dept,
        count,
        pct,
        deptCourses,
      };
    });
  }, [students, courses]);

  const recentStudents = useMemo(() => students.slice(0, 6), [students]);

  const columns: Column<Student>[] = [
    {
      key: "name",
      header: "Student",
      render: (student) => {
        const fullName = `${student.firstName} ${student.lastName}`;
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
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
      header: "Student ID",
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
        <div>
          <p className="text-[#18181b] whitespace-nowrap">{student.department}</p>
          <p className="text-[12px] text-[#71717a]">{student.cohort}</p>
        </div>
      ),
    },
    {
      key: "courses",
      header: "Enrollments",
      align: "center",
      render: (student) => {
        const count = getStudentEnrollments(student.id).filter(
          (e) => e.status === "ENROLLED"
        ).length;
        return (
          <span className="inline-flex items-center rounded-md bg-[#f2f2ee] px-2 py-0.5 text-[12px] font-medium text-[#18181b] tabular-nums">
            {count} {count === 1 ? "course" : "courses"}
          </span>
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
      align: "right",
      render: (student) => <StatusBadge label={student.status} />,
    },
  ];

  return (
    <AppShell requiredRole="ADMIN">
      <PageHeader
        title="Overview"
        meta="Fall 2026"
        description="Institution-wide student, course, and enrollment summary."
        actions={
          <>
            <Link href="/courses">
              <Button variant="secondary" icon={<BookOpen className="h-4 w-4" />}>
                Manage Courses
              </Button>
            </Link>
            <Link href="/students?action=new">
              <Button variant="primary" icon={<Plus className="h-4 w-4" />}>
                Add Student
              </Button>
            </Link>
          </>
        }
      />

      {/* Key Statistics */}
      <section aria-label="Key academic statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Students"
            value={metrics.totalStudents}
            icon={<Users className="h-4 w-4" />}
            trend={`${metrics.activeStudents} active`}
            trendTone="positive"
            helper="Across 4 departments"
          />
          <StatCard
            label="Active Courses"
            value={metrics.openCourses}
            icon={<BookOpen className="h-4 w-4" />}
            trend={`${metrics.totalCourses} total`}
            trendTone="neutral"
            helper={`${metrics.totalSeats} total seats`}
          />
          <StatCard
            label="Active Enrollments"
            value={metrics.activeEnrollments}
            icon={<ClipboardCheck className="h-4 w-4" />}
            trend="+12% this term"
            trendTone="positive"
            helper="Current semester"
          />
          <StatCard
            label="Avg. Attendance"
            value={`${metrics.avgAttendance}%`}
            icon={<TrendingUp className="h-4 w-4" />}
            trend={`Avg GPA ${metrics.avgGpa}`}
            trendTone="attention"
            helper="Institution average"
          />
        </div>
      </section>

      {/* Analytics Row */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EnrollmentTrendChart />
        </div>

        {/* Department Distribution */}
        <div className="rounded-xl border border-[#e6e6e0] bg-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-medium text-[#18181b]">
                Department Distribution
              </h2>
              <span className="text-[12px] text-[#71717a] tabular-nums">
                {metrics.totalStudents} students
              </span>
            </div>
            <p className="mt-0.5 text-[12.5px] text-[#71717a]">
              Enrollment share by academic faculty
            </p>

            <div className="mt-5 space-y-4">
              {departmentBreakdown.map((item) => (
                <div key={item.department} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-[#18181b] truncate pr-2">
                      {item.department}
                    </span>
                    <span className="text-[#52525b] tabular-nums whitespace-nowrap">
                      {item.count}{" "}
                      <span className="text-[#71717a] text-[12px]">
                        ({item.pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#f2f2ee] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1b4d3e] transition-all duration-300"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-[#efefe9] pt-4 flex items-center justify-between text-[12.5px]">
            <span className="text-[#71717a]">Course seat utilization</span>
            <span className="font-medium text-[#18181b] tabular-nums">
              {metrics.totalSeats > 0
                ? `${Math.round((metrics.activeEnrollments / metrics.totalSeats) * 100)}%`
                : "0%"}
            </span>
          </div>
        </div>
      </section>

      {/* Recent Student Records */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-medium text-[#18181b]">
              Recent Student Records
            </h2>
            <p className="text-[12.5px] text-[#71717a]">
              Select any student to inspect profile and course enrollments
            </p>
          </div>
          <Link
            href="/students"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1b4d3e] hover:text-[#143b2f] transition-colors"
          >
            <span>View all students</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <DataTable
          columns={columns}
          data={recentStudents}
          rowKey={(row) => row.id}
          onRowClick={(student) => router.push(`/students?view=${student.id}`)}
        />
      </section>
    </AppShell>
  );
}

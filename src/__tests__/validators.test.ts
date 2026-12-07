import { describe, expect, it } from "vitest";
import {
  createCourseSchema,
  createEnrollmentSchema,
  createStudentSchema,
  loginSchema,
  updateSelfProfileSchema,
} from "@/lib/validators";

describe("Zod input validators", () => {
  it("validates login credentials", () => {
    expect(
      loginSchema.safeParse({
        email: "admin@studentos.edu",
        password: "Admin@123",
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "not-an-email",
        password: "123",
      }).success
    ).toBe(false);
  });

  it("normalizes student email and rejects out-of-range GPA", () => {
    const valid = createStudentSchema.parse({
      firstName: "Amara",
      lastName: "Perera",
      email: "AMARA@StudentOS.edu",
      department: "Computer Science",
      cohort: "Fall 2026",
      gpa: 3.85,
    });
    expect(valid.email).toBe("amara@studentos.edu");

    const invalidGpa = createStudentSchema.safeParse({
      firstName: "Amara",
      lastName: "Perera",
      email: "amara@studentos.edu",
      department: "Computer Science",
      cohort: "Fall 2026",
      gpa: 5.2,
    });
    expect(invalidGpa.success).toBe(false);
  });

  it("uppercases course code and enforces capacity bounds", () => {
    const parsed = createCourseSchema.parse({
      code: "cs-204",
      title: "Algorithms",
      department: "Computer Science",
      instructor: "Dr. Mendis",
      credits: 4,
      capacity: 30,
    });
    expect(parsed.code).toBe("CS-204");

    expect(
      createCourseSchema.safeParse({
        code: "cs-204",
        title: "Algorithms",
        department: "Computer Science",
        instructor: "Dr. Mendis",
        credits: 4,
        capacity: 0,
      }).success
    ).toBe(false);
  });

  it("requires both studentId and courseId for enrollments", () => {
    expect(
      createEnrollmentSchema.safeParse({
        studentId: "stu-1",
        courseId: "crs-1",
      }).success
    ).toBe(true);
    expect(
      createEnrollmentSchema.safeParse({ studentId: "", courseId: "crs-1" })
        .success
    ).toBe(false);
  });

  it("validates student self-profile update", () => {
    expect(
      updateSelfProfileSchema.safeParse({
        firstName: "Amara",
        lastName: "Perera",
        phone: "+94 77 412 8830",
      }).success
    ).toBe(true);
    expect(
      updateSelfProfileSchema.safeParse({
        firstName: "",
        lastName: "Perera",
        phone: "123",
      }).success
    ).toBe(false);
  });
});

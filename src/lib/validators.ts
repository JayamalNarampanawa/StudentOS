import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid institutional email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10).optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .regex(/[A-Za-z]/, "New password must contain at least one letter.")
      .regex(/[0-9]/, "New password must contain at least one number."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const createStudentSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(80),
  lastName: z.string().trim().min(1, "Last name is required.").max(80),
  email: z
    .string()
    .trim()
    .email("Valid institutional email is required.")
    .toLowerCase(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .optional(),
  phone: z.string().trim().max(40).optional().default("Not provided"),
  department: z.string().trim().min(2, "Department is required.").max(100),
  cohort: z.string().trim().min(2, "Cohort is required.").max(50),
  gpa: z.coerce.number().min(0).max(4).optional().default(3.5),
  attendanceRate: z.coerce.number().int().min(0).max(100).optional().default(92),
  status: z.enum(["ACTIVE", "INACTIVE", "GRADUATED"]).optional().default("ACTIVE"),
  address: z.string().trim().max(200).optional().default("Not provided"),
  emergencyContact: z.string().trim().max(150).optional().default("Not provided"),
});

export const updateStudentSchema = createStudentSchema
  .omit({ password: true })
  .partial();

export const updateSelfProfileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(80),
  lastName: z.string().trim().min(1, "Last name is required.").max(80),
  phone: z.string().trim().min(3, "Phone number is required.").max(40),
  address: z.string().trim().max(200).optional().default("Not provided"),
  emergencyContact: z.string().trim().max(150).optional().default("Not provided"),
});

export const createCourseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Course code is required.")
    .max(20)
    .transform((v) => v.toUpperCase()),
  title: z.string().trim().min(2, "Course title is required.").max(140),
  department: z.string().trim().min(2, "Department is required.").max(100),
  instructor: z.string().trim().min(2, "Instructor name is required.").max(100),
  credits: z.coerce.number().int().min(1).max(10),
  capacity: z.coerce.number().int().min(1).max(500),
  schedule: z.string().trim().min(2).max(120).optional().default("TBD"),
  semester: z.string().trim().min(2).max(60).optional().default("Fall 2026"),
  status: z.enum(["OPEN", "FULL", "DRAFT", "ARCHIVED"]).optional().default("OPEN"),
  description: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .default("Syllabus and course details pending update."),
});

export const updateCourseSchema = createCourseSchema.partial();

export const createEnrollmentSchema = z.object({
  studentId: z.string().trim().min(1, "Student ID is required."),
  courseId: z.string().trim().min(1, "Course ID is required."),
});

export const updateEnrollmentSchema = z.object({
  status: z.enum(["ENROLLED", "COMPLETED", "DROPPED"]).optional(),
  grade: z.string().trim().max(10).nullable().optional(),
  progress: z.coerce.number().int().min(0).max(100).optional(),
});

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3, "Title is required.").max(140),
  content: z.string().trim().min(5, "Content is required.").max(2000),
  category: z.enum(["GENERAL", "ACADEMIC", "EXAM", "EVENT"]).optional().default("GENERAL"),
  targetDepartment: z.string().trim().min(2).max(80).optional().default("ALL"),
  pinned: z.boolean().optional().default(false),
});

export const updateAnnouncementSchema = createAnnouncementSchema.partial();

export const attendanceEntrySchema = z.object({
  studentId: z.string().trim().min(1, "Student ID is required."),
  status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]),
  note: z.string().trim().max(240).nullable().optional(),
});

export const batchAttendanceSchema = z.object({
  courseId: z.string().trim().min(1, "Course ID is required."),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format."),
  records: z
    .array(attendanceEntrySchema)
    .min(1, "At least one attendance record is required.")
    .max(500),
});

export const studentSelfEnrollSchema = z.object({
  courseId: z.string().trim().min(1, "Course ID is required."),
});

import { describe, it, expect } from "vitest";
import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  batchAttendanceSchema,
  studentSelfEnrollSchema,
} from "@/lib/validators";
import { parseCourseSchedule, gradeToPoints } from "@/lib/schedule";

describe("Announcement and Attendance validators", () => {
  it("validates createAnnouncementSchema defaults and rejects short titles", () => {
    const parsed = createAnnouncementSchema.parse({
      title: "Midterm Week Reminder",
      content: "Please arrive 15 minutes before the hall opens.",
    });
    expect(parsed.category).toBe("GENERAL");
    expect(parsed.targetDepartment).toBe("ALL");
    expect(parsed.pinned).toBe(false);

    expect(() =>
      createAnnouncementSchema.parse({ title: "Hi", content: "Too short" })
    ).toThrow();
  });

  it("allows partial announcement updates", () => {
    const updated = updateAnnouncementSchema.parse({ pinned: true });
    expect(updated.pinned).toBe(true);
  });

  it("validates batchAttendanceSchema date format and record entries", () => {
    const valid = batchAttendanceSchema.parse({
      courseId: "course-123",
      date: "2026-10-14",
      records: [
        { studentId: "stu-1", status: "PRESENT" },
        { studentId: "stu-2", status: "LATE", note: "Arrived 10m late" },
      ],
    });
    expect(valid.records).toHaveLength(2);

    expect(() =>
      batchAttendanceSchema.parse({
        courseId: "course-123",
        date: "14-10-2026",
        records: [{ studentId: "stu-1", status: "PRESENT" }],
      })
    ).toThrow();
  });

  it("validates studentSelfEnrollSchema", () => {
    expect(studentSelfEnrollSchema.parse({ courseId: "c1" }).courseId).toBe("c1");
    expect(() => studentSelfEnrollSchema.parse({ courseId: "" })).toThrow();
  });
});

describe("Schedule timetable parser & GPA mapping", () => {
  it("parses multi-day schedules into sorted weekday slots", () => {
    const slots = parseCourseSchedule("Mon / Wed 10:00 AM - 11:30 AM");
    expect(slots).toHaveLength(2);
    expect(slots[0].day).toBe("Mon");
    expect(slots[1].day).toBe("Wed");
    expect(slots[0].startMinutes).toBe(600);
  });

  it("returns empty slots for TBD schedules", () => {
    expect(parseCourseSchedule("TBD")).toEqual([]);
  });

  it("maps standard letter grades to 4.0 GPA points", () => {
    expect(gradeToPoints("A")).toBe(4.0);
    expect(gradeToPoints("B+")).toBe(3.3);
    expect(gradeToPoints(null)).toBeNull();
  });
});

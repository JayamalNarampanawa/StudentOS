export type Weekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri";

export const WEEKDAYS: Weekday[] = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export interface TimetableSlot {
  day: Weekday;
  time: string;
  startMinutes: number;
}

const DAY_ALIASES: Array<{ token: string; day: Weekday }> = [
  { token: "Mon", day: "Mon" },
  { token: "Tue", day: "Tue" },
  { token: "Wed", day: "Wed" },
  { token: "Thu", day: "Thu" },
  { token: "Fri", day: "Fri" },
];

function parseTimeToMinutes(timeSegment: string): number {
  const match = timeSegment.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return 9 * 60;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3]?.toUpperCase();
  if (period === "PM" && hours < 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/**
 * Parses a course schedule string (e.g. "Mon / Wed 10:00 AM - 11:30 AM" or "Tue / Thu 02:00 PM")
 * into sorted weekly timetable slots across Mon-Fri.
 */
export function parseCourseSchedule(schedule: string): TimetableSlot[] {
  if (!schedule || schedule.trim().toUpperCase() === "TBD") {
    return [];
  }

  const matchedDays = DAY_ALIASES.filter(({ token }) =>
    new RegExp(`\\b${token}\\b`, "i").test(schedule)
  ).map(({ day }) => day);

  if (matchedDays.length === 0) {
    return [];
  }

  const timeMatch = schedule.match(
    /(\d{1,2}:\d{2}\s*(?:AM|PM)?(?:\s*-\s*\d{1,2}:\d{2}\s*(?:AM|PM)?)?)/i
  );
  const timeLabel = timeMatch ? timeMatch[1].trim() : "Scheduled";
  const startMinutes = parseTimeToMinutes(timeLabel);

  return matchedDays.map((day) => ({
    day,
    time: timeLabel,
    startMinutes,
  }));
}

export function gradeToPoints(grade?: string | null): number | null {
  if (!grade) return null;
  const g = grade.trim().toUpperCase();
  const map: Record<string, number> = {
    "A+": 4.0,
    A: 4.0,
    "A-": 3.7,
    "B+": 3.3,
    B: 3.0,
    "B-": 2.7,
    "C+": 2.3,
    C: 2.0,
    "C-": 1.7,
    D: 1.0,
    F: 0.0,
  };
  return map[g] ?? null;
}

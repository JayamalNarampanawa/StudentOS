import { beforeEach, describe, expect, it } from "vitest";
import {
  clearAllCache,
  getCached,
  invalidateCache,
  setCached,
} from "@/lib/query-cache";

describe("Client SWR query cache", () => {
  beforeEach(() => {
    clearAllCache();
  });

  it("stores and retrieves cached entries synchronously", () => {
    setCached("/api/students?page=1&limit=8", { total: 12 });
    expect(getCached<{ total: number }>("/api/students?page=1&limit=8")).toEqual({
      total: 12,
    });
  });

  it("invalidates only keys matching given prefixes", () => {
    setCached("/api/students?page=1", [1, 2]);
    setCached("/api/courses?page=1", [3, 4]);
    setCached("/api/dashboard/stats", { count: 10 });

    invalidateCache("/api/students", "/api/dashboard");

    expect(getCached("/api/students?page=1")).toBeNull();
    expect(getCached("/api/dashboard/stats")).toBeNull();
    expect(getCached("/api/courses?page=1")).toEqual([3, 4]);
  });

  it("clears all cached entries on session reset", () => {
    setCached("/api/student/me", { name: "Amara" });
    setCached("/api/courses?page=1", []);

    clearAllCache();

    expect(getCached("/api/student/me")).toBeNull();
    expect(getCached("/api/courses?page=1")).toBeNull();
  });
});

"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ActivityItem } from "@/types";
import { apiFetch } from "@/lib/api-client";
import { useAuth } from "@/context/AuthContext";

interface DataContextValue {
  activities: ActivityItem[];
  refreshActivities: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

interface AuditLogApiItem {
  id: string;
  action: string;
  entityType: string;
  summary: string;
  createdAt: string;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  const refreshActivities = useCallback(async () => {
    if (!user || user.role !== "ADMIN") {
      setActivities([]);
      return;
    }
    try {
      const res = await apiFetch<{ data: AuditLogApiItem[] }>(
        "/api/audit-logs?limit=10"
      );
      setActivities(
        res.data.map((item) => ({
          id: item.id,
          action: item.action,
          subject: item.summary,
          timestamp: new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }).format(new Date(item.createdAt)),
          category:
            item.entityType === "COURSE"
              ? "course"
              : item.entityType === "ENROLLMENT"
              ? "enrollment"
              : item.entityType === "AUTH"
              ? "auth"
              : "student",
        }))
      );
    } catch {
      // Keep existing activities silently if request fails
    }
  }, [user]);

  useEffect(() => {
    void refreshActivities();
  }, [refreshActivities]);

  const value = useMemo(
    () => ({ activities, refreshActivities }),
    [activities, refreshActivities]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error("useData must be used within a DataProvider");
  }
  return ctx;
}

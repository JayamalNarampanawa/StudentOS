"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, RefreshCw, Shield } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterControl } from "@/components/ui/FilterControl";
import { DataTable, Column } from "@/components/ui/DataTable";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { getCached, setCached } from "@/lib/query-cache";

interface AuditLogRow {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  createdAt: string;
}

const ENTITY_COLORS: Record<string, string> = {
  AUTH: "bg-[#f3eefa] text-[#6b46c1] border-[#e2d8f5]",
  STUDENT: "bg-[#fdf1e8] text-[#c25e22] border-[#f6decb]",
  COURSE: "bg-[#e7f3ee] text-[#1d6b52] border-[#cde5db]",
  ENROLLMENT: "bg-[#edf4fc] text-[#2b6cb0] border-[#d2e4f8]",
};

export default function AuditLogsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<AuditLogRow[]>(
    () =>
      getCached<{ data: AuditLogRow[] }>("/api/audit-logs?limit=50")?.data ?? []
  );
  const [loading, setLoading] = useState(
    () => getCached<{ data: AuditLogRow[] }>("/api/audit-logs?limit=50") === null
  );
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 250);
  const [entityType, setEntityType] = useState("ALL");

  const fetchLogs = useCallback(
    async (signal?: AbortSignal) => {
      const params = new URLSearchParams({ limit: "50" });
      if (entityType !== "ALL") params.set("entityType", entityType);
      if (debouncedQuery.trim()) params.set("search", debouncedQuery.trim());
      const url = `/api/audit-logs?${params.toString()}`;

      const cached = getCached<{ data: AuditLogRow[] }>(url);
      if (cached) {
        setLogs(cached.data);
        setLoading(false);
      } else {
        setLoading(true);
      }

      try {
        const res = await apiFetch<{ data: AuditLogRow[] }>(url, { signal });
        setCached(url, res);
        setLogs(res.data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        showToast(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load audit logs",
          "error"
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [entityType, debouncedQuery, showToast]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchLogs(controller.signal);
    return () => controller.abort();
  }, [fetchLogs]);

  const columns: Column<AuditLogRow>[] = [
    {
      key: "timestamp",
      header: "Timestamp",
      render: (row) => (
        <span className="text-[12.5px] text-[#5c5f62] tabular-nums whitespace-nowrap">
          {new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }).format(new Date(row.createdAt))}
        </span>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (row) => (
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium ${
            ENTITY_COLORS[row.entityType] ??
            "bg-[#f4f4f5] text-[#52525b] border-[#e4e4e7]"
          }`}
        >
          {row.entityType}
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      render: (row) => (
        <span className="font-medium text-[#1c1d1f] whitespace-nowrap">
          {row.action}
        </span>
      ),
    },
    {
      key: "summary",
      header: "Details",
      render: (row) => (
        <span className="text-[#5c5f62]">{row.summary}</span>
      ),
    },
    {
      key: "actor",
      header: "Actor",
      align: "right",
      render: (row) => (
        <span className="font-mono text-[12px] text-[#75787c] whitespace-nowrap">
          {row.actorEmail}
        </span>
      ),
    },
  ];

  return (
    <AppShell requiredRole="ADMIN">
      <PageHeader
        title="Activity & Audit Log"
        meta={`${logs.length} events`}
        description="Track authentication events, student profile updates, course changes, and enrollments."
        actions={
          <Button
            variant="secondary"
            pill
            icon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void fetchLogs()}
          >
            Refresh
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search by actor email, action, or details..."
          className="w-full sm:max-w-sm"
        />

        <div className="flex items-center gap-2.5">
          <FilterControl
            label="Filter by category"
            value={entityType}
            onChange={setEntityType}
            options={[
              { value: "ALL", label: "All Categories" },
              { value: "AUTH", label: "Authentication" },
              { value: "STUDENT", label: "Students" },
              { value: "COURSE", label: "Courses" },
              { value: "ENROLLMENT", label: "Enrollments" },
            ]}
          />
          {(query || entityType !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setEntityType("ALL");
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {loading && logs.length === 0 ? (
        <TableSkeleton rows={8} columns={5} />
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <DataTable
            columns={columns}
            data={logs}
            rowKey={(row) => row.id}
            emptyState={
              <EmptyState
                icon={<Shield className="h-5 w-5" />}
                title="No audit events found"
                description="No recorded activity matches your current search or filter."
                action={
                  <Button
                    variant="secondary"
                    icon={<Activity className="h-4 w-4" />}
                    onClick={() => {
                      setQuery("");
                      setEntityType("ALL");
                    }}
                  >
                    Reset filters
                  </Button>
                }
              />
            }
          />
        </div>
      )}
    </AppShell>
  );
}

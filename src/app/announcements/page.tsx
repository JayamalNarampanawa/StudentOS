"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Megaphone,
  Pin,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  Building2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterControl } from "@/components/ui/FilterControl";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { StatCardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useData } from "@/context/DataContext";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { getCached, invalidateCache, setCached } from "@/lib/query-cache";
import { Announcement, AnnouncementCategory } from "@/types";
import { cn, formatDate } from "@/lib/utils";

const CATEGORY_STYLES: Record<
  AnnouncementCategory,
  { bg: string; text: string; label: string }
> = {
  GENERAL: { bg: "bg-[#f2f0ea]", text: "text-[#5c5f62]", label: "General" },
  ACADEMIC: { bg: "bg-[#eaf6ee]", text: "text-[#1d6b52]", label: "Academic" },
  EXAM: { bg: "bg-[#fdf1e8]", text: "text-[#c25e22]", label: "Exam" },
  EVENT: { bg: "bg-[#e9f2fc]", text: "text-[#2563eb]", label: "Event" },
};

const DEPARTMENTS = [
  "ALL",
  "Computer Science",
  "Data Science",
  "Software Engineering",
  "Information Systems",
  "Cybersecurity",
];

interface AnnouncementFormState {
  title: string;
  content: string;
  category: AnnouncementCategory;
  targetDepartment: string;
  pinned: boolean;
}

const EMPTY_FORM: AnnouncementFormState = {
  title: "",
  content: "",
  category: "GENERAL",
  targetDepartment: "ALL",
  pinned: false,
};

export default function AnnouncementsPage() {
  const { showToast } = useToast();
  const { refreshActivities } = useData();

  const cachedList =
    getCached<{ announcements: Announcement[]; total: number }>(
      "/api/announcements?limit=50"
    )?.announcements ?? [];

  const [announcements, setAnnouncements] = useState<Announcement[]>(cachedList);
  const [loading, setLoading] = useState(cachedList.length === 0);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState<AnnouncementFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAnnouncements = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await apiFetch<{ announcements: Announcement[]; total: number }>(
        "/api/announcements?limit=50",
        { signal }
      );
      setCached("/api/announcements?limit=50", res);
      setAnnouncements(res.announcements);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      showToast("Failed to load announcements.", "error");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const controller = new AbortController();
    loadAnnouncements(controller.signal);
    return () => controller.abort();
  }, [loadAnnouncements]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return announcements.filter((item) => {
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.targetDepartment.toLowerCase().includes(q)
      );
    });
  }, [announcements, categoryFilter, query]);

  const pinnedCount = useMemo(
    () => announcements.filter((a) => a.pinned).length,
    [announcements]
  );
  const examCount = useMemo(
    () => announcements.filter((a) => a.category === "EXAM").length,
    [announcements]
  );

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (item: Announcement) => {
    setEditing(item);
    setForm({
      title: item.title,
      content: item.content,
      category: item.category,
      targetDepartment: item.targetDepartment,
      pinned: item.pinned,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/announcements/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
        showToast("Notice updated successfully.", "success");
      } else {
        await apiFetch("/api/announcements", {
          method: "POST",
          body: JSON.stringify(form),
        });
        showToast("Notice published to portal.", "success");
      }
      invalidateCache("/api/announcements");
      setModalOpen(false);
      await loadAnnouncements();
      refreshActivities();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to save notice.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePin = async (item: Announcement) => {
    try {
      await apiFetch(`/api/announcements/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ pinned: !item.pinned }),
      });
      invalidateCache("/api/announcements");
      showToast(
        item.pinned ? "Notice unpinned from top." : "Notice pinned to top.",
        "success"
      );
      await loadAnnouncements();
      refreshActivities();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Unable to update pin state.",
        "error"
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/announcements/${deleteTarget.id}`, {
        method: "DELETE",
      });
      invalidateCache("/api/announcements");
      showToast("Notice removed.", "success");
      setDeleteTarget(null);
      await loadAnnouncements();
      refreshActivities();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Unable to delete notice.",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell requiredRole="ADMIN">
      <PageHeader
        title="Campus Notices & Announcements"
        meta={`${announcements.length} total`}
        description="Broadcast academic deadlines, exam schedules, and campus events across cohorts and faculties."
        actions={
          <Button
            variant="primary"
            pill
            icon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            Publish Notice
          </Button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Published Notices"
            value={announcements.length}
            icon={<Megaphone className="h-[18px] w-[18px]" />}
            iconTone="emerald"
            trend="Active feed"
            trendTone="positive"
          />
          <StatCard
            label="Pinned Highlights"
            value={pinnedCount}
            icon={<Pin className="h-[18px] w-[18px]" />}
            iconTone="peach"
            trend="Top visibility"
            trendTone="peach"
          />
          <StatCard
            label="Exam & Deadlines"
            value={examCount}
            icon={<Calendar className="h-[18px] w-[18px]" />}
            iconTone="charcoal"
            trend="Student alerts"
            trendTone="neutral"
          />
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search notices by title, content, or faculty..."
          className="w-full sm:w-80"
        />
        <FilterControl
          label="Filter by category"
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={[
            { value: "ALL", label: "All Categories" },
            { value: "GENERAL", label: "General" },
            { value: "ACADEMIC", label: "Academic" },
            { value: "EXAM", label: "Exam & Finals" },
            { value: "EVENT", label: "Campus Event" },
          ]}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-5 w-5" />}
          title="No announcements found"
          description="Publish a campus-wide or department-specific notice for students and faculty."
          action={
            <Button variant="primary" pill onClick={openCreateModal}>
              Publish Notice
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const cat = CATEGORY_STYLES[item.category];
            return (
              <article
                key={item.id}
                className={cn(
                  "rounded-2xl border bg-white p-5 shadow-[0_1px_3px_rgba(28,29,31,0.03)] transition-colors",
                  item.pinned ? "border-[#d97736]/40 bg-[#fffdfb]" : "border-[#eae8e1]"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-medium",
                        cat.bg,
                        cat.text
                      )}
                    >
                      {cat.label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f3ef] px-2.5 py-0.5 text-[11.5px] font-medium text-[#5c5f62]">
                      <Building2 className="h-3 w-3" />
                      {item.targetDepartment === "ALL"
                        ? "All Faculties"
                        : item.targetDepartment}
                    </span>
                    {item.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fdf1e8] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#c25e22]">
                        <Pin className="h-3 w-3" />
                        Pinned
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTogglePin(item)}
                      title={item.pinned ? "Unpin notice" : "Pin notice"}
                      className={cn(
                        "rounded-lg p-1.5 transition-colors cursor-pointer",
                        item.pinned
                          ? "text-[#c25e22] bg-[#fdf1e8]"
                          : "text-[#75787c] hover:bg-[#f2f0ea] hover:text-[#1c1d1f]"
                      )}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title="Edit notice"
                      className="rounded-lg p-1.5 text-[#75787c] hover:bg-[#f2f0ea] hover:text-[#1c1d1f] transition-colors cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      title="Delete notice"
                      className="rounded-lg p-1.5 text-[#75787c] hover:bg-[#fdeceb] hover:text-[#b91c1c] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 text-[15.5px] font-semibold text-[#1c1d1f] leading-snug">
                  {item.title}
                </h3>
                <p className="mt-2 text-[13px] text-[#5c5f62] leading-relaxed">
                  {item.content}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-[#f0eee8] pt-3 text-[12px] text-[#8a8d91]">
                  <span>Posted by {item.authorName}</span>
                  <span className="tabular-nums">{formatDate(item.createdAt)}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Notice" : "Publish Campus Notice"}
        description="Published notices appear on the student portal and admin dashboard."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Headline"
            required
            placeholder="e.g., Fall 2026 Mid-Term Examination Timetable"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  category: e.target.value as AnnouncementCategory,
                }))
              }
              options={[
                { value: "GENERAL", label: "General" },
                { value: "ACADEMIC", label: "Academic" },
                { value: "EXAM", label: "Exam & Deadlines" },
                { value: "EVENT", label: "Campus Event" },
              ]}
            />
            <Select
              label="Target Audience"
              value={form.targetDepartment}
              onChange={(e) =>
                setForm((f) => ({ ...f, targetDepartment: e.target.value }))
              }
              options={DEPARTMENTS.map((dept) => ({
                value: dept,
                label: dept === "ALL" ? "All Faculties" : dept,
              }))}
            />
          </div>
          <Textarea
            label="Notice Content"
            required
            rows={4}
            placeholder="Share key instructions, dates, room details, or registration links..."
            value={form.content}
            onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
          />
          <label className="flex items-center gap-2.5 text-[13px] font-medium text-[#1c1d1f] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) =>
                setForm((f) => ({ ...f, pinned: e.target.checked }))
              }
              className="h-4 w-4 rounded border-[#d4d0c5] text-[#1d6b52] focus:ring-[#1d6b52]"
            />
            Pin this notice to the top of student and admin boards
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editing
                ? "Save Changes"
                : "Publish Notice"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Notice"
        description={`Are you sure you want to delete "${deleteTarget?.title ?? ""}"? Students will no longer see it.`}
        confirmLabel="Delete Notice"
        loading={deleting}
      />
    </AppShell>
  );
}

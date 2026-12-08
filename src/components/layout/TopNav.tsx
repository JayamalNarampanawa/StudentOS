"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Bell,
  Search,
  LogOut,
  UserCircle,
  KeyRound,
  FileCode2,
  ChevronRight,
} from "lucide-react";
import { AuthUser, ActivityItem } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { formatCurrentDate } from "@/lib/utils";

const ChangePasswordModal = dynamic(() =>
  import("@/components/auth/ChangePasswordModal").then(
    (m) => m.ChangePasswordModal
  )
);

interface TopNavProps {
  user: AuthUser;
  activities: ActivityItem[];
  onOpenMobileMenu: () => void;
  onLogout: () => void;
}

function getRouteHeading(pathname: string, role: AuthUser["role"]): string {
  if (pathname.startsWith("/students")) return "Students";
  if (pathname.startsWith("/courses")) return "Courses";
  if (pathname.startsWith("/enrollments")) return "Enrollments";
  if (pathname.startsWith("/attendance")) return "Attendance";
  if (pathname.startsWith("/announcements")) return "Notices & Announcements";
  if (pathname.startsWith("/audit-logs")) return "Activity Log";
  if (pathname.startsWith("/student/profile")) return "My Profile";
  if (pathname.startsWith("/student")) return "My Courses";
  return role === "ADMIN" ? "Dashboard" : "My Courses";
}

export function TopNav({
  user,
  activities,
  onOpenMobileMenu,
  onLogout,
}: TopNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [quickQuery, setQuickQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const routeTitle = getRouteHeading(pathname, user.role);

  useEffect(() => {
    if (!notificationsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotificationsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [notificationsOpen]);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (!trimmed) return;
    if (user.role === "ADMIN") {
      router.push(`/students?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push(`/student?q=${encodeURIComponent(trimmed)}`);
    }
    setQuickQuery("");
  };

  const userMenuItems = [
    ...(user.role === "STUDENT"
      ? [
          {
            label: "My Profile",
            icon: <UserCircle className="h-4 w-4" />,
            onClick: () => router.push("/student/profile"),
          },
        ]
      : [
          {
            label: "API Documentation",
            icon: <FileCode2 className="h-4 w-4" />,
            onClick: () => router.push("/docs"),
          },
        ]),
    {
      label: "Change Password",
      icon: <KeyRound className="h-4 w-4" />,
      onClick: () => setPasswordModalOpen(true),
    },
    {
      label: "Log out",
      icon: <LogOut className="h-4 w-4" />,
      onClick: onLogout,
      danger: true,
      dividerBefore: true,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 h-[72px] border-b border-[#eae8e1] bg-[#f4f3ef]/90 backdrop-blur-xs">
        <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-full border border-[#eae8e1] bg-white text-[#5c5f62] hover:bg-[#faf9f6] hover:text-[#1c1d1f] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0 leading-tight">
              <span className="block text-[16px] font-semibold tracking-[-0.01em] text-[#1c1d1f]">
                {routeTitle}
              </span>
              <span className="mt-0.5 hidden sm:block text-[12px] text-[#8a8d91] whitespace-nowrap">
                {formatCurrentDate()}
              </span>
            </div>
          </div>

          {user.role === "ADMIN" && (
            <form
              onSubmit={handleQuickSearch}
              className="hidden md:block flex-1 max-w-sm mx-4"
            >
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a8d91]"
                />
                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search students by name or ID..."
                  aria-label="Search students by name or ID"
                  className="h-10 w-full rounded-full border border-[#eae8e1] bg-white pl-10 pr-4 text-[13.5px] text-[#1c1d1f] shadow-[0_1px_4px_rgba(28,29,31,0.03)] placeholder:text-[#9ca0a5] hover:border-[#d8d5cc] focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52] transition-colors"
                />
              </div>
            </form>
          )}

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((prev) => !prev)}
                aria-label="View notifications"
                aria-expanded={notificationsOpen}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#eae8e1] bg-white text-[#5c5f62] shadow-[0_1px_4px_rgba(28,29,31,0.03)] hover:bg-[#faf9f6] hover:text-[#1c1d1f] transition-colors cursor-pointer"
              >
                <Bell className="h-[17px] w-[17px]" />
                {activities.length > 0 && (
                  <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#d97736] ring-2 ring-white" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#eae8e1] bg-white py-2 shadow-[0_12px_32px_-6px_rgba(28,29,31,0.12)] z-40">
                  <div className="flex items-center justify-between border-b border-[#f0eee8] px-4 py-2.5">
                    <span className="text-[13.5px] font-semibold text-[#1c1d1f]">
                      Recent Activity
                    </span>
                    <span className="rounded-full bg-[#fdf1e8] px-2 py-0.5 text-[11px] font-medium text-[#c25e22]">
                      {activities.length} updates
                    </span>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-[#f5f3ee]">
                    {activities.slice(0, 5).map((item) => (
                      <div key={item.id} className="px-4 py-2.5">
                        <p className="text-[12.5px] text-[#1c1d1f] leading-4">
                          <span className="font-medium">{item.action}:</span>{" "}
                          {item.subject}
                        </p>
                        <p className="mt-1 text-[11.5px] text-[#8a8d91]">
                          {item.timestamp}
                        </p>
                      </div>
                    ))}
                    {activities.length === 0 && (
                      <p className="px-4 py-6 text-center text-[12.5px] text-[#8a8d91]">
                        No recent updates.
                      </p>
                    )}
                  </div>
                  {user.role === "ADMIN" && (
                    <div className="border-t border-[#f0eee8] px-4 pt-2 pb-1">
                      <Link
                        href="/audit-logs"
                        onClick={() => setNotificationsOpen(false)}
                        className="block text-center text-[12px] font-medium text-[#1d6b52] hover:underline"
                      >
                        View full activity log →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            <DropdownMenu
              align="right"
              ariaLabel="Account menu"
              items={userMenuItems}
              trigger={
                <div className="flex items-center gap-2.5 rounded-full border border-[#eae8e1] bg-white pl-1.5 pr-3 py-1 shadow-[0_1px_4px_rgba(28,29,31,0.03)] hover:bg-[#faf9f6] transition-colors">
                  <Avatar name={user.name} size="md" />
                  <div className="hidden sm:block text-left leading-tight">
                    <span className="block text-[13px] font-semibold text-[#1c1d1f]">
                      {user.name}
                    </span>
                    <span className="block text-[11px] text-[#8a8d91]">
                      {user.title ??
                        (user.role === "ADMIN" ? "Administrator" : "Student")}
                    </span>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-[#8a8d91] hidden sm:block" />
                </div>
              }
            />
          </div>
        </div>
      </header>

      {passwordModalOpen && (
        <ChangePasswordModal
          open={passwordModalOpen}
          onClose={() => setPasswordModalOpen(false)}
        />
      )}
    </>
  );
}

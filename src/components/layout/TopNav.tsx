"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  Bell,
  Search,
  LogOut,
  UserCircle,
  ChevronDown,
} from "lucide-react";
import { AuthUser, ActivityItem } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { formatCurrentDate } from "@/lib/utils";

interface TopNavProps {
  user: AuthUser;
  activities: ActivityItem[];
  onOpenMobileMenu: () => void;
  onLogout: () => void;
}

export function TopNav({
  user,
  activities,
  onOpenMobileMenu,
  onLogout,
}: TopNavProps) {
  const router = useRouter();
  const [quickQuery, setQuickQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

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
      : []),
    {
      label: "Sign out",
      icon: <LogOut className="h-4 w-4" />,
      onClick: onLogout,
      danger: true,
      dividerBefore: user.role === "STUDENT",
    },
  ];

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[#e6e6e0] bg-[#fafaf8]/95 backdrop-blur-xs">
      <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto">
        {/* Left: Mobile trigger + Date / Quick Search */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#e6e6e0] bg-white text-[#52525b] hover:bg-[#f2f2ee] hover:text-[#18181b] cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <span className="hidden md:inline-block text-[12.5px] text-[#71717a] whitespace-nowrap">
            {formatCurrentDate()}
          </span>
        </div>

        {/* Center/Right: Search + Notifications + Profile */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {user.role === "ADMIN" && (
            <form onSubmit={handleQuickSearch} className="hidden sm:block w-60 md:w-72">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717a]"
                />
                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Jump to student..."
                  aria-label="Jump to student"
                  className="h-9 w-full rounded-lg border border-[#e6e6e0] bg-white pl-8.5 pr-3 text-[13px] text-[#18181b] placeholder:text-[#a1a1aa] hover:border-[#d4d4cc] focus:outline-none focus:ring-2 focus:ring-[#1b4d3e]/20 focus:border-[#1b4d3e] transition-colors"
                />
              </div>
            </form>
          )}

          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label="View notifications"
              aria-expanded={notificationsOpen}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e6e6e0] bg-white text-[#52525b] hover:bg-[#f2f2ee] hover:text-[#18181b] transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {activities.length > 0 && (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#1b4d3e]" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#e6e6e0] bg-white py-2 shadow-sm z-40">
                <div className="flex items-center justify-between border-b border-[#efefe9] px-4 py-2">
                  <span className="text-[13px] font-medium text-[#18181b]">
                    Recent Activity
                  </span>
                  <span className="text-[11.5px] text-[#71717a]">
                    {activities.length} updates
                  </span>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-[#f2f2ee]">
                  {activities.slice(0, 5).map((item) => (
                    <div key={item.id} className="px-4 py-2.5">
                      <p className="text-[12.5px] text-[#18181b] leading-4">
                        <span className="font-medium">{item.action}:</span>{" "}
                        {item.subject}
                      </p>
                      <p className="mt-1 text-[11.5px] text-[#71717a]">
                        {item.timestamp}
                      </p>
                    </div>
                  ))}
                  {activities.length === 0 && (
                    <p className="px-4 py-6 text-center text-[12.5px] text-[#71717a]">
                      No recent updates.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Menu */}
          <DropdownMenu
            align="right"
            ariaLabel="Account menu"
            items={userMenuItems}
            trigger={
              <div className="flex items-center gap-2.5 rounded-lg border border-[#e6e6e0] bg-white pl-1.5 pr-2.5 py-1 hover:bg-[#f2f2ee] transition-colors">
                <Avatar name={user.name} size="sm" />
                <div className="hidden sm:block text-left leading-tight">
                  <span className="block text-[13px] font-medium text-[#18181b]">
                    {user.name}
                  </span>
                  <span className="block text-[11px] text-[#71717a]">
                    {user.title ?? (user.role === "ADMIN" ? "Administrator" : "Student")}
                  </span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[#71717a] hidden sm:block" />
              </div>
            }
          />
        </div>
      </div>
    </header>
  );
}

"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Users,
  BookOpen,
  ClipboardList,
  CalendarCheck2,
  Megaphone,
  Activity,
  UserCircle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { prefetchCached } from "@/lib/query-cache";
import { UserRole } from "@/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

interface SidebarProps {
  role: UserRole;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
}

const adminNavItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutGrid className="h-[18px] w-[18px]" />,
  },
  {
    label: "Students",
    href: "/students",
    icon: <Users className="h-[18px] w-[18px]" />,
  },
  {
    label: "Courses",
    href: "/courses",
    icon: <BookOpen className="h-[18px] w-[18px]" />,
  },
  {
    label: "Enrollments",
    href: "/enrollments",
    icon: <ClipboardList className="h-[18px] w-[18px]" />,
  },
  {
    label: "Attendance",
    href: "/attendance",
    icon: <CalendarCheck2 className="h-[18px] w-[18px]" />,
  },
  {
    label: "Notices",
    href: "/announcements",
    icon: <Megaphone className="h-[18px] w-[18px]" />,
  },
  {
    label: "Activity Log",
    href: "/audit-logs",
    icon: <Activity className="h-[18px] w-[18px]" />,
  },
];

const studentNavItems: NavItem[] = [
  {
    label: "My Courses",
    href: "/student",
    icon: <BookOpen className="h-[18px] w-[18px]" />,
  },
  {
    label: "My Profile",
    href: "/student/profile",
    icon: <UserCircle className="h-[18px] w-[18px]" />,
  },
];

const PREFETCH_ENDPOINT_MAP: Record<string, string> = {
  "/dashboard": "/api/dashboard/stats",
  "/students": "/api/students?page=1&limit=8",
  "/courses": "/api/courses?page=1&limit=8",
  "/enrollments": "/api/enrollments?page=1&limit=10",
  "/attendance": "/api/courses?limit=50",
  "/announcements": "/api/announcements?limit=20",
  "/audit-logs": "/api/audit-logs?limit=50",
  "/student": "/api/student/courses",
  "/student/profile": "/api/student/me",
};

export function Sidebar({
  role,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  const pathname = usePathname();
  const navItems = role === "ADMIN" ? adminNavItems : studentNavItems;

  const isActive = (href: string) => {
    if (href === "/student" && pathname === "/student") return true;
    if (href === "/student" && pathname.startsWith("/student/")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderContent = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col bg-[#faf9f6] border-r border-[#eae8e1]">
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-[72px] items-center px-4",
            isCompact ? "justify-center" : "justify-between"
          )}
        >
          <Link
            href={role === "ADMIN" ? "/dashboard" : "/student"}
            onClick={isMobile ? onCloseMobile : undefined}
            className="flex items-center gap-2.5 min-w-0"
          >
            <Image
              src="/images/studentos-logo.png"
              alt="StudentOS logo"
              width={38}
              height={38}
              priority
              className="h-[38px] w-[38px] shrink-0 rounded-full object-cover shadow-[0_2px_6px_rgba(28,29,31,0.08)]"
            />
            {!isCompact && (
              <div className="min-w-0">
                <span className="block text-[16px] font-semibold tracking-[-0.02em] text-[#1c1d1f] leading-none">
                  StudentOS
                </span>
                <span className="mt-1 block text-[11px] font-normal text-[#8a8d91] leading-none">
                  {role === "ADMIN" ? "Academic Suite" : "Student Portal"}
                </span>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#75787c] hover:bg-[#efede7] hover:text-[#1c1d1f] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#75787c] hover:bg-[#efede7] hover:text-[#1c1d1f] transition-colors cursor-pointer"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3.5 py-3 space-y-1.5" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const prefetchTarget = PREFETCH_ENDPOINT_MAP[item.href];
            const triggerPrefetch = () => {
              if (prefetchTarget) prefetchCached(prefetchTarget);
            };
            return (
              <Link
                key={item.href}
                href={item.href}
                onMouseEnter={triggerPrefetch}
                onFocus={triggerPrefetch}
                onClick={isMobile ? onCloseMobile : undefined}
                title={isCompact ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-colors duration-150",
                  isCompact && "justify-center px-2",
                  active
                    ? "bg-[#fdf1e8] text-[#c25e22]"
                    : "text-[#5c5f62] hover:bg-[#f1efe9] hover:text-[#1c1d1f]"
                )}
              >
                <span
                  className={cn(
                    "shrink-0",
                    active ? "text-[#d97736]" : "text-[#75787c]"
                  )}
                >
                  {item.icon}
                </span>
                {!isCompact && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="border-t border-[#efede7] p-3.5 space-y-1">
          {!isMobile && isCompact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex w-full items-center justify-center rounded-xl py-2.5 text-[#75787c] hover:bg-[#f1efe9] hover:text-[#1c1d1f] transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="h-[18px] w-[18px]" />
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            title={isCompact ? "Log out" : undefined}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium text-[#5c5f62] hover:bg-[#f1efe9] hover:text-[#1c1d1f] transition-colors cursor-pointer",
              isCompact && "justify-center px-2"
            )}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0 text-[#75787c]" />
            {!isCompact && <span>Log out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={cn(
          "hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200",
          collapsed ? "w-[74px]" : "w-[236px]"
        )}
      >
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1c1d1f]/25 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[260px] max-w-[85vw] h-full shadow-lg">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

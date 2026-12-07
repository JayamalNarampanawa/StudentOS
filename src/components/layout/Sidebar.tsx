"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  UserCircle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  GraduationCap,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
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
    icon: <LayoutDashboard className="h-[18px] w-[18px]" />,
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
      <div className="flex h-full flex-col bg-[#fafaf8] border-r border-[#e6e6e0]">
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-16 items-center border-b border-[#efefe9] px-4",
            isCompact ? "justify-center" : "justify-between"
          )}
        >
          <Link
            href={role === "ADMIN" ? "/dashboard" : "/student"}
            onClick={isMobile ? onCloseMobile : undefined}
            className="flex items-center gap-2.5 min-w-0"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1b4d3e] text-white">
              <GraduationCap className="h-[18px] w-[18px]" />
            </span>
            {!isCompact && (
              <div className="min-w-0">
                <span className="block text-[15px] font-semibold tracking-[-0.015em] text-[#18181b] leading-none">
                  StudentOS
                </span>
                <span className="mt-1 block text-[11px] font-normal text-[#71717a] leading-none">
                  {role === "ADMIN" ? "Admin Console" : "Student Portal"}
                </span>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717a] hover:bg-[#f2f2ee] hover:text-[#18181b] cursor-pointer"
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
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717a] hover:bg-[#f2f2ee] hover:text-[#18181b] transition-colors cursor-pointer"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
          {!isCompact && (
            <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#71717a]">
              {role === "ADMIN" ? "Management" : "Academics"}
            </p>
          )}
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={isMobile ? onCloseMobile : undefined}
                title={isCompact ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150",
                  isCompact && "justify-center px-2",
                  active
                    ? "bg-[#edf4f1] text-[#1b4d3e]"
                    : "text-[#52525b] hover:bg-[#f2f2ee] hover:text-[#18181b]"
                )}
              >
                <span
                  className={cn(
                    "shrink-0",
                    active ? "text-[#1b4d3e]" : "text-[#71717a]"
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
        <div className="border-t border-[#efefe9] p-3 space-y-1">
          {!isMobile && isCompact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex w-full items-center justify-center rounded-lg py-2 text-[#71717a] hover:bg-[#f2f2ee] hover:text-[#18181b] transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="h-[18px] w-[18px]" />
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            title={isCompact ? "Sign out" : undefined}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-[#52525b] hover:bg-[#f2f2ee] hover:text-[#18181b] transition-colors cursor-pointer",
              isCompact && "justify-center px-2"
            )}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0 text-[#71717a]" />
            {!isCompact && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200",
          collapsed ? "w-[72px]" : "w-[236px]"
        )}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#18181b]/30"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[260px] max-w-[85vw] h-full">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

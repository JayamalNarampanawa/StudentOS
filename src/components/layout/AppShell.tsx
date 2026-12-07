"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { UserRole } from "@/types";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";

interface AppShellProps {
  requiredRole: UserRole;
  children: React.ReactNode;
}

export function AppShell({ requiredRole, children }: AppShellProps) {
  const { user, isReady, logout } = useAuth();
  const { activities } = useData();
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isReady) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== requiredRole) {
      router.replace(user.role === "ADMIN" ? "/dashboard" : "/student");
    }
  }, [isReady, user, requiredRole, router]);

  if (!isReady || !user || user.role !== requiredRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f7f5]">
        <div className="flex items-center gap-2.5 text-[13.5px] text-[#71717a]">
          <span className="h-2 w-2 rounded-full bg-[#1b4d3e] animate-pulse" />
          <span>Loading workspace...</span>
        </div>
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <div className="flex min-h-screen bg-[#f7f7f5]">
      <Sidebar
        role={user.role}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          user={user}
          activities={activities}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1320px] space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

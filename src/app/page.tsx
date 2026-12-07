"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function HomePage() {
  const { user, isReady } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isReady) return;
    if (!user) {
      router.replace("/login");
    } else if (user.role === "ADMIN") {
      router.replace("/dashboard");
    } else {
      router.replace("/student");
    }
  }, [isReady, user, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f7f5]">
      <div className="flex items-center gap-2.5 text-[13.5px] text-[#71717a]">
        <span className="h-2 w-2 rounded-full bg-[#1b4d3e] animate-pulse" />
        <span>Redirecting...</span>
      </div>
    </div>
  );
}

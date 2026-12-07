"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, GraduationCap, ArrowRight, ShieldCheck, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";

export default function LoginPage() {
  const { user, isReady, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isReady || !user) return;
    router.replace(user.role === "ADMIN" ? "/dashboard" : "/student");
  }, [isReady, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your institutional email and password.");
      return;
    }

    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? "Authentication failed.");
      return;
    }

    if (result.user) {
      router.replace(result.user.role === "ADMIN" ? "/dashboard" : "/student");
    }
  };

  const fillDemo = (role: "ADMIN" | "STUDENT") => {
    setError(null);
    if (role === "ADMIN") {
      setEmail("admin@studentos.edu");
      setPassword("Admin@123");
    } else {
      setEmail("amara.perera@studentos.edu");
      setPassword("Student@123");
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f7f5] flex flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-[420px]">
        {/* Brand Header */}
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b4d3e] text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-[20px] font-semibold tracking-[-0.015em] text-[#18181b]">
            Sign in to StudentOS
          </h1>
          <p className="mt-1 text-[13.5px] text-[#71717a]">
            Academic administration & student records portal
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-xl border border-[#e6e6e0] bg-white p-6 sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[#f9cfcf] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] text-[#991b1b]"
              >
                {error}
              </div>
            )}

            <Input
              label="Institutional Email"
              type="email"
              autoComplete="email"
              placeholder="name@studentos.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="rounded p-1 text-[#71717a] hover:text-[#18181b] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
            />

            <div className="pt-1">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="w-full"
              >
                <span>Sign in</span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </Button>
            </div>
          </form>

          {/* Subtle Demo Credential Switcher */}
          <div className="mt-6 border-t border-[#efefe9] pt-5">
            <p className="text-[12px] font-medium text-[#71717a] mb-2.5">
              Quick Demo Credentials
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo("ADMIN")}
                className="flex items-start gap-2.5 rounded-lg border border-[#e6e6e0] bg-[#fafaf8] p-2.5 text-left hover:border-[#d4d4cc] hover:bg-[#f2f2ee] transition-colors cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 text-[#1b4d3e] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="block text-[12.5px] font-medium text-[#18181b]">
                    Admin Panel
                  </span>
                  <span className="block text-[11px] text-[#71717a] truncate">
                    admin@studentos.edu
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillDemo("STUDENT")}
                className="flex items-start gap-2.5 rounded-lg border border-[#e6e6e0] bg-[#fafaf8] p-2.5 text-left hover:border-[#d4d4cc] hover:bg-[#f2f2ee] transition-colors cursor-pointer"
              >
                <User className="h-4 w-4 text-[#52525b] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="block text-[12.5px] font-medium text-[#18181b]">
                    Student View
                  </span>
                  <span className="block text-[11px] text-[#71717a] truncate">
                    amara.perera@studentos.edu
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-[12px] text-[#71717a]">
          YMBA FutureGen Technical Assessment · StudentOS
        </p>
      </div>
    </div>
  );
}

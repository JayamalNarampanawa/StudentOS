"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  User,
  CheckCircle2,
} from "lucide-react";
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
    <div className="min-h-screen bg-[#f4f3ef] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[920px] rounded-[24px] border border-[#eae8e1] bg-white p-3 shadow-[0_12px_36px_-12px_rgba(28,29,31,0.08)] grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Left Warm Institutional Panel (matching Dashboard Hero) */}
        <div
          className="md:col-span-5 rounded-[18px] p-7 text-white flex flex-col justify-between min-h-[260px] md:min-h-[500px]"
          style={{
            background:
              "linear-gradient(150deg, #b88a64 0%, #7d9276 48%, #26604b 100%)",
          }}
        >
          <div>
            <div className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs text-white">
                <GraduationCap className="h-5 w-5" />
              </span>
              <span className="text-[17px] font-semibold tracking-[-0.015em]">
                StudentOS
              </span>
            </div>

            <h1 className="mt-8 text-[24px] font-semibold tracking-[-0.02em] leading-snug">
              Calm, structured academic management.
            </h1>
            <p className="mt-2.5 text-[13.5px] text-white/85 leading-relaxed">
              Manage student records, course capacities, and semester enrollments
              from one cohesive workspace.
            </p>
          </div>

          <div className="mt-8 space-y-2.5 text-[12.5px] text-white/90">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#fdf1e8] shrink-0" />
              <span>Role-based Admin & Student portals</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#fdf1e8] shrink-0" />
              <span>Live course roster & seat management</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#fdf1e8] shrink-0" />
              <span>YMBA FutureGen Technical Assessment</span>
            </div>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="md:col-span-7 p-5 sm:p-8 flex flex-col justify-center">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#fdf1e8] px-3 py-1 text-[11.5px] font-medium text-[#c25e22]">
              Fall Semester 2026
            </span>
            <h2 className="mt-3 text-[21px] font-semibold tracking-[-0.015em] text-[#1c1d1f]">
              Welcome back
            </h2>
            <p className="mt-1 text-[13.5px] text-[#75787c]">
              Sign in with your institutional credentials to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#f9cfcf] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] text-[#991b1b]"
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
                  className="rounded-full p-1 text-[#75787c] hover:text-[#1c1d1f] cursor-pointer"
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
                pill
                loading={submitting}
                className="w-full"
              >
                <span>Sign in</span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </Button>
            </div>
          </form>

          {/* Demo Account Cards */}
          <div className="mt-6 border-t border-[#f0eee8] pt-5">
            <p className="text-[12px] font-medium text-[#75787c] mb-2.5">
              Quick Demo Access
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo("ADMIN")}
                className="flex items-center gap-3 rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-3 text-left hover:border-[#d8d5cc] hover:bg-[#f5f3ee] transition-colors cursor-pointer"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e7f3ee] text-[#1d6b52]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <span className="block text-[12.5px] font-semibold text-[#1c1d1f]">
                    Admin Console
                  </span>
                  <span className="block text-[11px] text-[#75787c] truncate">
                    admin@studentos.edu
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillDemo("STUDENT")}
                className="flex items-center gap-3 rounded-2xl border border-[#eae8e1] bg-[#faf9f6] p-3 text-left hover:border-[#d8d5cc] hover:bg-[#f5f3ee] transition-colors cursor-pointer"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fdf1e8] text-[#d97736]">
                  <User className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <span className="block text-[12.5px] font-semibold text-[#1c1d1f]">
                    Student Portal
                  </span>
                  <span className="block text-[11px] text-[#75787c] truncate">
                    amara.perera@studentos.edu
                  </span>
                </div>
              </button>
            </div>
            <div className="mt-4 flex items-center justify-between text-[12px] text-[#75787c]">
              <span>Interactive OpenAPI Specification</span>
              <Link
                href="/docs"
                className="font-medium text-[#1d6b52] hover:underline"
              >
                Swagger API Docs →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

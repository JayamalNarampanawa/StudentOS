"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowLeft, KeyRound, Save } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { useToast } from "@/components/ui/Toast";
import { ProfileSkeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { getCached, invalidateCache, setCached } from "@/lib/query-cache";
import { Student } from "@/types";
import { formatDate } from "@/lib/utils";

const ChangePasswordModal = dynamic(() =>
  import("@/components/auth/ChangePasswordModal").then(
    (m) => m.ChangePasswordModal
  )
);

export default function StudentProfilePage() {
  const { updateCurrentUser } = useAuth();
  const { showToast } = useToast();

  const initialProfile = getCached<{ data: Student }>("/api/student/me")?.data ?? null;
  const [student, setStudent] = useState<Student | null>(initialProfile);
  const [loading, setLoading] = useState(initialProfile === null);
  const [saving, setSaving] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const [firstName, setFirstName] = useState(initialProfile?.firstName ?? "");
  const [lastName, setLastName] = useState(initialProfile?.lastName ?? "");
  const [phone, setPhone] = useState(initialProfile?.phone ?? "");
  const [address, setAddress] = useState(initialProfile?.address ?? "");
  const [emergencyContact, setEmergencyContact] = useState(
    initialProfile?.emergencyContact ?? ""
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await apiFetch<{ data: Student }>("/api/student/me", {
          signal: controller.signal,
        });
        setCached("/api/student/me", res);
        const s = res.data;
        setStudent(s);
        setFirstName(s.firstName);
        setLastName(s.lastName);
        setPhone(s.phone);
        setAddress(s.address);
        setEmergencyContact(s.emergencyContact);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        showToast(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load profile",
          "error"
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.firstName = "First name is required.";
    if (!lastName.trim()) errs.lastName = "Last name is required.";
    if (!phone.trim()) errs.phone = "Phone number is required.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const res = await apiFetch<{ data: Student }>("/api/student/me", {
        method: "PATCH",
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          address: address.trim() || "Not provided",
          emergencyContact: emergencyContact.trim() || "Not provided",
        }),
      });
      setCached("/api/student/me", res);
      invalidateCache("/api/student");
      setStudent(res.data);
      updateCurrentUser({
        name: `${res.data.firstName} ${res.data.lastName}`,
      });
      showToast("Your profile has been updated");
    } catch (err) {
      if (err instanceof ApiClientError && err.details) {
        setErrors(err.details);
      }
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to save profile",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const fullName = student ? `${student.firstName} ${student.lastName}` : "";

  return (
    <AppShell requiredRole="STUDENT">
      <PageHeader
        title="My Profile"
        meta={student?.studentCode}
        description="View your institutional details and keep your contact information up to date."
        actions={
          <>
            <Button
              variant="secondary"
              pill
              icon={<KeyRound className="h-4 w-4" />}
              onClick={() => setPasswordModalOpen(true)}
            >
              Change Password
            </Button>
            <Link href="/student">
              <Button
                variant="secondary"
                pill
                icon={<ArrowLeft className="h-4 w-4" />}
              >
                Back to Courses
              </Button>
            </Link>
          </>
        }
      />

      {loading || !student ? (
        <ProfileSkeleton />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)] space-y-5 h-fit">
            <div className="flex items-center gap-3.5">
              <Avatar name={fullName} size="lg" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#1c1d1f] truncate">
                  {fullName}
                </p>
                <p className="text-[12.5px] text-[#75787c] truncate">
                  {student.email}
                </p>
              </div>
            </div>

            <dl className="divide-y divide-[#f0eee8] border-t border-[#f0eee8] pt-2 text-[13px]">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#75787c]">Student ID</dt>
                <dd className="font-mono font-medium text-[#1c1d1f] tabular-nums">
                  {student.studentCode}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#75787c]">Department</dt>
                <dd className="font-medium text-[#1c1d1f]">
                  {student.department}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#75787c]">Cohort</dt>
                <dd className="text-[#1c1d1f]">{student.cohort}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#75787c]">Enrolled Since</dt>
                <dd className="text-[#1c1d1f] tabular-nums">
                  {formatDate(student.enrolledAt)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#75787c]">Status</dt>
                <dd>
                  <StatusBadge label={student.status} />
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-[#eae8e1] bg-white p-6 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)]">
            <div className="border-b border-[#f0eee8] pb-4 mb-5">
              <h2 className="text-[15px] font-medium text-[#1c1d1f]">
                Personal & Contact Information
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#75787c]">
                Academic department and email changes require registrar approval.
              </p>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="First Name"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  error={errors.firstName}
                />
                <Input
                  label="Last Name"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  error={errors.lastName}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Institutional Email"
                  value={student.email}
                  disabled
                  hint="Managed by Academic Registrar"
                />
                <Input
                  label="Phone Number"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  error={errors.phone}
                />
              </div>

              <Input
                label="Residential Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, City"
              />

              <Input
                label="Emergency Contact"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="Contact name & phone number"
              />

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#f0eee8]">
                <Button
                  type="submit"
                  variant="primary"
                  pill
                  loading={saving}
                  icon={<Save className="h-4 w-4" />}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {passwordModalOpen && (
        <ChangePasswordModal
          open={passwordModalOpen}
          onClose={() => setPasswordModalOpen(false)}
        />
      )}
    </AppShell>
  );
}

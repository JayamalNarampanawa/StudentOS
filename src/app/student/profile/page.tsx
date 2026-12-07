"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { formatDate } from "@/lib/utils";

export default function StudentProfilePage() {
  const { user, updateCurrentUser } = useAuth();
  const { students, updateStudent } = useData();
  const { showToast } = useToast();

  const currentStudent = useMemo(
    () =>
      students.find(
        (s) => s.id === user?.studentId || s.email === user?.email
      ) ?? students[0],
    [students, user]
  );

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!currentStudent) return;
    setFirstName(currentStudent.firstName);
    setLastName(currentStudent.lastName);
    setPhone(currentStudent.phone);
    setAddress(currentStudent.address);
    setEmergencyContact(currentStudent.emergencyContact);
  }, [currentStudent]);

  if (!currentStudent) return null;

  const fullName = `${currentStudent.firstName} ${currentStudent.lastName}`;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.firstName = "First name is required.";
    if (!lastName.trim()) errs.lastName = "Last name is required.";
    if (!phone.trim()) errs.phone = "Phone number is required.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    updateStudent(currentStudent.id, {
      firstName: cleanFirst,
      lastName: cleanLast,
      phone: phone.trim(),
      address: address.trim() || "Not provided",
      emergencyContact: emergencyContact.trim() || "Not provided",
    });
    updateCurrentUser({ name: `${cleanFirst} ${cleanLast}` });
    showToast("Your profile has been updated");
  };

  return (
    <AppShell requiredRole="STUDENT">
      <PageHeader
        title="My Profile"
        meta={currentStudent.studentCode}
        description="View your institutional details and keep your contact information up to date."
        actions={
          <Link href="/student">
            <Button variant="secondary" pill icon={<ArrowLeft className="h-4 w-4" />}>
              Back to Courses
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Institutional Record Summary (Read-only) */}
        <div className="rounded-2xl border border-[#eae8e1] bg-white p-5 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)] space-y-5 h-fit">
          <div className="flex items-center gap-3.5">
            <Avatar name={fullName} size="lg" />
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[#18181b] truncate">
                {fullName}
              </p>
              <p className="text-[12.5px] text-[#71717a] truncate">
                {currentStudent.email}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-[#efefe9] border-t border-[#efefe9] pt-2 text-[13px]">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#71717a]">Student ID</dt>
              <dd className="font-mono font-medium text-[#18181b] tabular-nums">
                {currentStudent.studentCode}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#71717a]">Department</dt>
              <dd className="font-medium text-[#18181b]">
                {currentStudent.department}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#71717a]">Cohort</dt>
              <dd className="text-[#18181b]">{currentStudent.cohort}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#71717a]">Enrolled Since</dt>
              <dd className="text-[#18181b] tabular-nums">
                {formatDate(currentStudent.enrolledAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#71717a]">Status</dt>
              <dd>
                <StatusBadge label={currentStudent.status} />
              </dd>
            </div>
          </dl>
        </div>

        {/* Editable Personal Details Form */}
        <div className="lg:col-span-2 rounded-2xl border border-[#eae8e1] bg-white p-6 shadow-[0_2px_10px_-2px_rgba(28,29,31,0.04)]">
          <div className="border-b border-[#f0eee8] pb-4 mb-5">
            <h2 className="text-[15px] font-medium text-[#18181b]">
              Personal & Contact Information
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#71717a]">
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
                value={currentStudent.email}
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
                icon={<Save className="h-4 w-4" />}
              >
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}

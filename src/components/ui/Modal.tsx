"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  variant?: "modal" | "drawer";
  size?: "md" | "lg";
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = "modal",
  size = "md",
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  if (variant === "drawer") {
    return (
      <div
        className="fixed inset-0 z-50 flex justify-end"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div
          className="fixed inset-0 bg-[#18181b]/30 transition-opacity"
          onClick={onClose}
        />
        <div
          className={cn(
            "relative z-10 flex h-full w-full flex-col border-l border-[#e6e6e0] bg-white",
            size === "lg" ? "max-w-xl" : "max-w-md"
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#efefe9] px-6 py-4">
            <div className="min-w-0">
              <h2
                id="modal-title"
                className="text-[16px] font-semibold text-[#18181b] leading-6"
              >
                {title}
              </h2>
              {description && (
                <p className="mt-0.5 text-[13px] text-[#71717a]">{description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717a] hover:bg-[#f2f2ee] hover:text-[#18181b] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && (
            <div className="border-t border-[#efefe9] bg-[#fafaf8] px-6 py-3.5 flex items-center justify-end gap-2.5">
              {footer}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="fixed inset-0 bg-[#18181b]/30 transition-opacity"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative z-10 flex max-h-[90vh] w-full flex-col rounded-xl border border-[#e6e6e0] bg-white shadow-sm",
          size === "lg" ? "max-w-xl" : "max-w-lg"
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#efefe9] px-6 py-4">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="text-[16px] font-semibold text-[#18181b] leading-6"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-[13px] text-[#71717a]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717a] hover:bg-[#f2f2ee] hover:text-[#18181b] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="border-t border-[#efefe9] bg-[#fafaf8] px-6 py-3.5 rounded-b-xl flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

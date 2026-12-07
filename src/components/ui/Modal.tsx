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
          className="fixed inset-0 bg-[#1c1d1f]/25 backdrop-blur-[1px] transition-opacity"
          onClick={onClose}
        />
        <div
          className={cn(
            "relative z-10 flex h-full w-full flex-col border-l border-[#eae8e1] bg-white shadow-[-8px_0_28px_rgba(28,29,31,0.08)]",
            size === "lg" ? "max-w-xl" : "max-w-md"
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#f0eee8] px-6 py-4">
            <div className="min-w-0">
              <h2
                id="modal-title"
                className="text-[16px] font-semibold text-[#1c1d1f] leading-6"
              >
                {title}
              </h2>
              {description && (
                <p className="mt-0.5 text-[13px] text-[#75787c]">{description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#75787c] hover:bg-[#f2f0ea] hover:text-[#1c1d1f] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto scroll-smooth-touch px-6 py-5">{children}</div>
          {footer && (
            <div className="border-t border-[#f0eee8] bg-[#faf9f6] px-6 py-3.5 flex items-center justify-end gap-2.5">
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
        className="fixed inset-0 bg-[#1c1d1f]/25 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative z-10 flex max-h-[90vh] w-full flex-col rounded-2xl border border-[#eae8e1] bg-white shadow-[0_12px_36px_-8px_rgba(28,29,31,0.14)]",
          size === "lg" ? "max-w-xl" : "max-w-lg"
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#f0eee8] px-6 py-4">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="text-[16px] font-semibold text-[#1c1d1f] leading-6"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-[13px] text-[#75787c]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#75787c] hover:bg-[#f2f0ea] hover:text-[#1c1d1f] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto scroll-smooth-touch px-6 py-5">{children}</div>

        {footer && (
          <div className="border-t border-[#f0eee8] bg-[#faf9f6] px-6 py-3.5 rounded-b-2xl flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

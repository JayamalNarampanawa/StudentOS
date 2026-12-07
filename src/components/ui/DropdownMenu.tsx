"use client";

import React, { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DropdownItem {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  dividerBefore?: boolean;
}

interface DropdownMenuProps {
  items: DropdownItem[];
  trigger?: React.ReactNode;
  align?: "left" | "right";
  ariaLabel?: string;
}

export function DropdownMenu({
  items,
  trigger,
  align = "right",
  ariaLabel = "Open menu",
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative inline-block text-left"
      onClick={(e) => e.stopPropagation()}
    >
      {trigger ? (
        <div
          role="button"
          tabIndex={0}
          aria-expanded={open}
          aria-label={ariaLabel}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setOpen((prev) => !prev);
            }
          }}
          className="cursor-pointer"
        >
          {trigger}
        </div>
      ) : (
        <button
          type="button"
          aria-expanded={open}
          aria-label={ariaLabel}
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717a] hover:bg-[#f2f2ee] hover:text-[#18181b] transition-colors cursor-pointer"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      )}

      {open && (
        <div
          role="menu"
          className={cn(
            "absolute z-40 mt-1.5 w-48 rounded-xl border border-[#e6e6e0] bg-white py-1.5 shadow-sm",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {items.map((item, idx) => (
            <React.Fragment key={item.label + idx}>
              {item.dividerBefore && (
                <div className="my-1 border-t border-[#efefe9]" />
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[13px] transition-colors cursor-pointer",
                  item.danger
                    ? "text-[#b91c1c] hover:bg-[#fef2f2]"
                    : "text-[#18181b] hover:bg-[#f2f2ee]"
                )}
              >
                {item.icon && (
                  <span
                    className={cn(
                      "shrink-0",
                      item.danger ? "text-[#b91c1c]" : "text-[#71717a]"
                    )}
                  >
                    {item.icon}
                  </span>
                )}
                <span>{item.label}</span>
              </button>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

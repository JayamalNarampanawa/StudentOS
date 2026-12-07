"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#1d6b52] text-white border border-[#1d6b52] hover:bg-[#165541] active:bg-[#124635] shadow-[0_1px_3px_rgba(29,107,82,0.22)]",
  secondary:
    "bg-white text-[#1c1d1f] border border-[#eae8e1] hover:bg-[#faf9f6] hover:border-[#d8d5cc] active:bg-[#f2f0ea] shadow-[0_1px_2px_rgba(28,29,31,0.03)]",
  ghost:
    "bg-transparent text-[#5c5f62] border border-transparent hover:bg-[#f2f0ea] hover:text-[#1c1d1f]",
  danger:
    "bg-[#b91c1c] text-white border border-[#b91c1c] hover:bg-[#991b1b] active:bg-[#7f1d1d]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-[13px] gap-1.5",
  md: "h-9 px-4 text-[13.5px] gap-2",
  lg: "h-10 px-5 text-[14px] gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "secondary",
      size = "md",
      pill = false,
      loading = false,
      icon,
      children,
      className,
      disabled,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer select-none whitespace-nowrap",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6b52]/25 focus-visible:ring-offset-1",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          pill ? "rounded-full" : "rounded-xl",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        ) : icon ? (
          <span className="shrink-0 inline-flex items-center">{icon}</span>
        ) : null}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

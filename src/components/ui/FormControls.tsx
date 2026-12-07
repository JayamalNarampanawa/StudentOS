"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface FieldWrapperProps {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function FieldWrapper({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: FieldWrapperProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-[13px] font-medium text-[#1c1d1f]"
        >
          {label}
          {required && <span className="text-[#b91c1c] ml-0.5">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-[12px] text-[#b91c1c]">{error}</p>
      ) : hint ? (
        <p className="text-[12px] text-[#75787c]">{hint}</p>
      ) : null}
    </div>
  );
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  rightElement?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, required, id, className, rightElement, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    return (
      <FieldWrapper
        label={label}
        htmlFor={inputId}
        error={error}
        hint={hint}
        required={required}
      >
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            required={required}
            className={cn(
              "w-full h-10 rounded-xl border bg-[#fcfcfa] px-3.5 text-[13.5px] text-[#1c1d1f] placeholder:text-[#9ca0a5]",
              "transition-colors duration-150",
              "focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]",
              "disabled:bg-[#f2f0ea] disabled:text-[#75787c] disabled:cursor-not-allowed",
              error ? "border-[#dc2626]" : "border-[#e6e3da] hover:border-[#d4d0c5]",
              rightElement ? "pr-10" : undefined,
              className
            )}
            {...props}
          />
          {rightElement && (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3">
              {rightElement}
            </div>
          )}
        </div>
      </FieldWrapper>
    );
  }
);
Input.displayName = "Input";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, required, id, options, className, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;
    return (
      <FieldWrapper
        label={label}
        htmlFor={selectId}
        error={error}
        hint={hint}
        required={required}
      >
        <select
          ref={ref}
          id={selectId}
          required={required}
          className={cn(
            "w-full h-10 rounded-xl border bg-[#fcfcfa] px-3.5 text-[13.5px] text-[#1c1d1f]",
            "transition-colors duration-150",
            "focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]",
            "disabled:bg-[#f2f0ea] disabled:text-[#75787c] disabled:cursor-not-allowed",
            error ? "border-[#dc2626]" : "border-[#e6e3da] hover:border-[#d4d0c5]",
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FieldWrapper>
    );
  }
);
Select.displayName = "Select";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, required, id, className, ...props }, ref) => {
    const generatedId = React.useId();
    const textareaId = id ?? generatedId;
    return (
      <FieldWrapper
        label={label}
        htmlFor={textareaId}
        error={error}
        hint={hint}
        required={required}
      >
        <textarea
          ref={ref}
          id={textareaId}
          required={required}
          className={cn(
            "w-full min-h-[88px] rounded-xl border bg-[#fcfcfa] px-3.5 py-2.5 text-[13.5px] text-[#1c1d1f] placeholder:text-[#9ca0a5]",
            "transition-colors duration-150",
            "focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6b52]/20 focus:border-[#1d6b52]",
            error ? "border-[#dc2626]" : "border-[#e6e3da] hover:border-[#d4d0c5]",
            className
          )}
          {...props}
        />
      </FieldWrapper>
    );
  }
);
Textarea.displayName = "Textarea";

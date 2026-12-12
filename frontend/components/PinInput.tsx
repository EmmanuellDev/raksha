"use client";

import { onlyDigits } from "@/components/digits";

interface PinInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  disabled?: boolean;
}

export function PinInput({ label, value, onChange, maxLength, disabled }: PinInputProps) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm text-neutral-300">{label}</span>
      <input
        aria-label={label}
        className="rounded-sm border border-neutral-700 bg-neutral-900 px-3 py-2 text-xl tracking-[0.4em]"
        type="password"
        autoComplete="current-password"
        inputMode="numeric"
        maxLength={maxLength}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(onlyDigits(e.target.value, maxLength))}
      />
    </label>
  );
}

"use client";

import { onlyDigits } from "@/components/digits";

export const LOCAL_PHONE_DIGITS = 10;

interface PhoneInputProps {
  countryCode: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function PhoneInput({ countryCode, value, onChange, disabled }: PhoneInputProps) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm text-neutral-300">Mobile number</span>
      <div className="flex items-stretch rounded-sm border border-neutral-700 bg-neutral-900">
        <span className="px-3 py-2 text-neutral-400">{countryCode}</span>
        <input
          aria-label="Mobile number"
          className="flex-1 bg-transparent px-2 py-2 text-lg"
          type="tel"
          autoComplete="tel-national"
          inputMode="numeric"
          maxLength={LOCAL_PHONE_DIGITS}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(onlyDigits(e.target.value, LOCAL_PHONE_DIGITS))}
        />
      </div>
    </label>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { FormError } from "@/components/FormError";
import { LOCAL_PHONE_DIGITS, PhoneInput } from "@/components/PhoneInput";
import { PinInput } from "@/components/PinInput";
import { describeError } from "@/lib/describeError";
import { config, useAuthStore } from "@/lib/session";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready = phone.length === LOCAL_PHONE_DIGITS && pin.length >= config.pinMinLength;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login({ phone: `${config.phoneCountryCode}${phone}`, pin });
      router.replace("/");
    } catch (err) {
      setError(describeError(err));
      setPin("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <h2 className="text-xl">Log in</h2>
      <PhoneInput countryCode={config.phoneCountryCode} value={phone} onChange={setPhone} disabled={busy} />
      <PinInput label="PIN" value={pin} onChange={setPin} maxLength={config.pinMaxLength} disabled={busy} />
      <FormError message={error} />
      <button type="submit" disabled={!ready || busy} className="rounded-sm bg-orange-600 px-4 py-2 disabled:opacity-50">
        {busy ? "Logging in…" : "Log in"}
      </button>
      <p className="text-sm text-neutral-400">
        New here? <Link href="/signup" className="underline">Create an account</Link>
      </p>
    </form>
  );
}

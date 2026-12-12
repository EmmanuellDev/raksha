"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { SignupFlow } from "@/components/SignupFlow";
import { sendOtp } from "@/lib/firebase";
import { config, useAuthStore } from "@/lib/session";

export default function SignupPage() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);

  return (
    <>
      <SignupFlow
        countryCode={config.phoneCountryCode}
        pinMinLength={config.pinMinLength}
        pinMaxLength={config.pinMaxLength}
        sendOtp={(phone, containerId) => sendOtp(config.firebase, phone, containerId)}
        register={register}
        onDone={() => router.replace("/")}
      />
      <p className="text-sm text-neutral-400">
        Already registered? <Link href="/login" className="underline">Log in</Link>
      </p>
    </>
  );
}

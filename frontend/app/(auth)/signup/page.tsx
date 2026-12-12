"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { SignupFlow } from "@/components/SignupFlow";
import { linkClass } from "@/components/ui";
import { sendOtp } from "@/lib/firebase";
import { config, useAuthStore } from "@/lib/session";

export default function SignupPage() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);

  return (
    <div data-auth="signup" className="auth-enter flex flex-col gap-5">
      <SignupFlow
        countryCode={config.phoneCountryCode}
        pinMinLength={config.pinMinLength}
        pinMaxLength={config.pinMaxLength}
        sendOtp={(phone, containerId) => sendOtp(config.firebase, phone, containerId)}
        register={register}
        onDone={() => router.replace("/home")}
      />
      <p className="text-center text-sm text-text-500">
        Already registered? <Link href="/login" className={linkClass}>Log in</Link>
      </p>
    </div>
  );
}

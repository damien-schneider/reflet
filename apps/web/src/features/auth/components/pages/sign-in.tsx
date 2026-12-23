"use client";

import { Notice } from "@/components/state/notice";
import { AuthPage } from "@/features/auth/components/auth-page";
import UnifiedAuthForm from "@/features/auth/components/unified-auth/unified-auth-form";
import type { AuthTrip } from "@/features/auth/lib/auth-trip";

interface SignInProps extends AuthTrip {
  /** Why they are back: Google or GitHub did not sign them in. */
  notice?: string;
}

export function SignIn({ email, notice, redirectTo }: SignInProps) {
  return (
    <AuthPage>
      <div className="flex flex-col gap-5">
        {notice ? <Notice tone="error">{notice}</Notice> : null}
        <UnifiedAuthForm defaultEmail={email} redirectTo={redirectTo} />
      </div>
    </AuthPage>
  );
}

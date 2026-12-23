"use client";

import type { HeadingLevel } from "@ctrl-ui/react/ui/typography";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { domAnimation, LazyMotion, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { AuthCard, AuthCardHead } from "@/features/auth/components/auth-card";
import { CreateStep } from "@/features/auth/components/unified-auth/steps/create-step";
import { EmailStep } from "@/features/auth/components/unified-auth/steps/email-step";
import { PasswordStep } from "@/features/auth/components/unified-auth/steps/password-step";
import type { AuthStep } from "@/features/auth/hooks/use-auth-steps";
import { useAuthSteps } from "@/features/auth/hooks/use-auth-steps";
import { safeRedirectPath } from "@/features/auth/lib/safe-redirect-path";

const HEAD: Record<AuthStep, { text: string; title: string }> = {
  create: {
    text: "Add your name and a password to finish.",
    title: "Create your account",
  },
  email: {
    text: "Enter your email to continue.",
    title: "Sign in or create an account",
  },
  password: {
    text: "Enter your password to sign in.",
    title: "Welcome back",
  },
};

const SLIDE_PX = 12;
const SLIDE = { duration: 0.22, ease: [0.32, 0.72, 0, 1] } as const;

function LegalNote() {
  return (
    <Text
      as="p"
      className="text-center text-pretty"
      size="caption"
      tone="muted"
    >
      By continuing you accept the{" "}
      <TextLink render={<Link href="/terms" target="_blank" />}>Terms</TextLink>{" "}
      and the{" "}
      <TextLink render={<Link href="/privacy" target="_blank" />}>
        Privacy policy
      </TextLink>
      .
    </Text>
  );
}

interface UnifiedAuthFormProps {
  /** Filled in, e.g. the address an invitation was sent to. */
  defaultEmail?: string;
  /** 2 where the page already has its own title. */
  headingLevel?: HeadingLevel;
  /** False inside a dialog, which is a card already. */
  isFramed?: boolean;
  /** Closes the dialog the form is in, before the page changes. */
  onLeave?: () => void;
  /** Path on this site to land on. Anything else falls back to the default. */
  redirectTo?: string;
}

/** One form to sign in and to create an account: email first, the rest follows. */
export default function UnifiedAuthForm({
  defaultEmail,
  headingLevel,
  isFramed,
  onLeave,
  redirectTo: requestedRedirect,
}: UnifiedAuthFormProps) {
  const redirectTo = safeRedirectPath(requestedRedirect);
  const { direction, email, goOn, startOver, step } =
    useAuthSteps(defaultEmail);
  const isStill = useReducedMotion() || direction === 0;
  const credentials = { email, onLeave, onStartOver: startOver, redirectTo };

  return (
    <div className="flex flex-col gap-5">
      <AuthCard isFramed={isFramed}>
        <AuthCardHead level={headingLevel} title={HEAD[step].title}>
          {HEAD[step].text}
        </AuthCardHead>
        <LazyMotion features={domAnimation}>
          <m.div
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-5"
            initial={isStill ? false : { opacity: 0, x: direction * SLIDE_PX }}
            key={step}
            transition={SLIDE}
          >
            {step === "email" ? (
              <EmailStep
                defaultEmail={email}
                goOn={goOn}
                hasFocus={direction !== 0}
                redirectTo={redirectTo}
              />
            ) : null}
            {step === "password" ? <PasswordStep {...credentials} /> : null}
            {step === "create" ? <CreateStep {...credentials} /> : null}
          </m.div>
        </LazyMotion>
      </AuthCard>
      <LegalNote />
    </div>
  );
}

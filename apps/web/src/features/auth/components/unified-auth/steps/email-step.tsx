"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { AuthSubmit } from "@/features/auth/components/auth-submit";
import { EmailField } from "@/features/auth/components/email-field";
import { SocialProviders } from "@/features/auth/components/unified-auth/social-providers";
import type { EmailForm } from "@/features/auth/lib/auth-schemas";
import { emailSchema } from "@/features/auth/lib/auth-schemas";

interface EmailStepProps {
  defaultEmail: string;
  goOn: (email: string) => Promise<string | null>;
  /** True after "Not you?": the address is what they came back for. */
  hasFocus: boolean;
  redirectTo?: string;
}

/** Step one: who is it? */
export function EmailStep({
  defaultEmail,
  goOn,
  hasFocus,
  redirectTo,
}: EmailStepProps) {
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
    setFocus,
  } = useForm<EmailForm>({
    defaultValues: { email: defaultEmail },
    reValidateMode: "onChange",
    resolver: zodResolver(emailSchema),
  });

  useEffect(() => {
    if (hasFocus) {
      setFocus("email", { shouldSelect: true });
    }
  }, [hasFocus, setFocus]);

  const submit = async ({ email }: EmailForm) => {
    const failure = await goOn(email);
    if (failure) {
      setError("root", { message: failure });
    }
  };

  return (
    <>
      <SocialProviders redirectTo={redirectTo} />
      <Text as="p" size="label" tone="muted">
        Or with your email
      </Text>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={handleSubmit(submit)}
      >
        <EmailField
          error={errors.email?.message}
          register={register("email")}
        />
        <AuthSubmit error={errors.root?.message} isSubmitting={isSubmitting}>
          Continue
        </AuthSubmit>
      </form>
    </>
  );
}

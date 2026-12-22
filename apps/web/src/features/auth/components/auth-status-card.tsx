import { cn } from "@ctrl-ui/react/lib/cn";
import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { AuthCard, AuthCardHead } from "@/features/auth/components/auth-card";
import { AuthPage } from "@/features/auth/components/auth-page";

const TONE_CLASS = {
  brand: "text-brand-text",
  danger: "text-destructive-text",
} as const;

interface AuthStatusCardProps {
  /** What to do next. */
  actions?: ReactNode;
  children: ReactNode;
  icon: Icon;
  title: string;
  tone?: keyof typeof TONE_CLASS;
}

/** What happened to a link or an email, on a page of its own. */
export function AuthStatusCard({
  actions,
  children,
  icon: StatusIcon,
  title,
  tone = "brand",
}: AuthStatusCardProps) {
  return (
    <AuthPage>
      <AuthCard>
        <span className="bg-well flex size-10 items-center justify-center rounded-full">
          <StatusIcon
            aria-hidden="true"
            className={cn("size-5", TONE_CLASS[tone])}
          />
        </span>
        <AuthCardHead title={title}>{children}</AuthCardHead>
        {actions ? <div className="flex flex-col gap-3">{actions}</div> : null}
      </AuthCard>
    </AuthPage>
  );
}

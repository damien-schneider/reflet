import { cn } from "@ctrl-ui/react/lib/cn";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { AuthCard, AuthCardHead } from "@/features/auth/components/auth-card";
import { AuthPage } from "@/features/auth/components/auth-page";

const TONE_CLASS = {
  brand: "text-brand-text",
  danger: "text-destructive-text",
} as const;

export interface StatusCardProps {
  /** What to do next. */
  actions?: ReactNode;
  children: ReactNode;
  icon: Icon;
  title: string;
  tone?: keyof typeof TONE_CLASS;
}

/** What happened to a link or an email, and what to do next. */
export function StatusCard({
  actions,
  children,
  icon: StatusIcon,
  title,
  tone = "brand",
}: StatusCardProps) {
  return (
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
  );
}

/** The same card while the link is still being read. */
export function PendingCard({ children }: { children: ReactNode }) {
  return (
    <AuthCard>
      <div
        className="flex min-h-40 flex-col items-center justify-center gap-4"
        role="status"
      >
        <Spinner aria-hidden="true" size="md" />
        <Text as="p" tone="muted">
          {children}
        </Text>
      </div>
    </AuthCard>
  );
}

export function AuthStatusCard(props: StatusCardProps) {
  return (
    <AuthPage>
      <StatusCard {...props} />
    </AuthPage>
  );
}

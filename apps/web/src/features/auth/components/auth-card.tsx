import { cn } from "@ctrl-ui/react/lib/cn";
import type { HeadingLevel } from "@ctrl-ui/react/ui/typography";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";

interface AuthCardProps {
  children: ReactNode;
  /** False inside a dialog, which is a card already. */
  isFramed?: boolean;
}

export function AuthCard({ children, isFramed = true }: AuthCardProps) {
  return (
    <section
      className={cn(
        "flex flex-col gap-5",
        isFramed && "bg-card shadow-raised rounded-2xl px-6 pt-8 pb-8 sm:px-9"
      )}
    >
      {children}
    </section>
  );
}

interface AuthCardHeadProps {
  children: ReactNode;
  level?: HeadingLevel;
  title: string;
}

/** Read out when a step replaces it. */
export function AuthCardHead({
  children,
  level = 1,
  title,
}: AuthCardHeadProps) {
  return (
    <header aria-live="polite" className="flex flex-col gap-2">
      <Heading className="text-balance" level={level} size="heading-1">
        {title}
      </Heading>
      <Text as="p" className="text-pretty wrap-anywhere" tone="muted">
        {children}
      </Text>
    </header>
  );
}

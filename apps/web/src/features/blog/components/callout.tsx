import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  CheckCircle,
  Info,
  Lightbulb,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

const CALLOUTS = {
  info: {
    icon: Info,
    ink: "text-muted-foreground",
    surface: "bg-well",
    title: "Note",
  },
  success: {
    icon: CheckCircle,
    ink: "text-success-text",
    surface: "bg-success-subtle",
    title: "Good to know",
  },
  tip: {
    icon: Lightbulb,
    ink: "text-success-text",
    surface: "bg-success-subtle",
    title: "Tip",
  },
  warning: {
    icon: WarningCircle,
    ink: "text-warning-text",
    surface: "bg-warning-subtle",
    title: "Watch out",
  },
} as const;

interface CalloutProps {
  children: ReactNode;
  title?: string;
  type?: keyof typeof CALLOUTS;
}

/** One thing to remember, next to the text it belongs to. */
export function Callout({ children, title, type = "info" }: CalloutProps) {
  const { icon: Icon, ink, surface, title: usualTitle } = CALLOUTS[type];
  return (
    <aside className={cn("my-8 flex gap-3 rounded-2xl px-5 py-4.5", surface)}>
      <span className={cn("mt-1 shrink-0", ink)}>
        <Icon aria-hidden="true" size={18} />
      </span>
      <div className="flex min-w-0 flex-col gap-1 [&>:last-child]:mb-0">
        <Text as="p" size="body-lg" weight="semibold">
          {title ?? usualTitle}
        </Text>
        {children}
      </div>
    </aside>
  );
}

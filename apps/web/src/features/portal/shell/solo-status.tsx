import { ButtonLink } from "@ctrl-ui/react/ui/button";
import Link from "next/link";
import type { ReactNode } from "react";
import type { StatusCardProps } from "@/features/auth/components/auth-status-card";
import { StatusCard } from "@/features/auth/components/auth-status-card";
import type { SoloShellProps } from "@/features/portal/shell/solo-shell";
import { SoloShell } from "@/features/portal/shell/solo-shell";

/** A public page that says one thing, on one card in the middle. */
export function SoloCard({ children, ...shell }: SoloShellProps) {
  return (
    <SoloShell {...shell}>
      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-100">{children}</div>
      </div>
    </SoloShell>
  );
}

/** On to the company, or to us when nothing tells whose link it was. */
const wayOn = ({ href, org }: Pick<SoloShellProps, "href" | "org">) => {
  if (org) {
    return href ? { href, label: `Go to ${org.name}` } : null;
  }
  return { href: "/", label: "Go to Reflet" };
};

interface SoloStatusProps extends Omit<StatusCardProps, "actions"> {
  /** What to do next, when it is more than going on. Null when nothing is. */
  action?: ReactNode;
  shell?: Omit<SoloShellProps, "children">;
}

/** What came of a link somebody got from a company, and the way on. */
export function SoloStatus({ action, shell = {}, ...card }: SoloStatusProps) {
  const way = wayOn(shell);
  const goOn = way ? (
    <ButtonLink render={<Link href={way.href} />} size="lg" variant="surface">
      {way.label}
    </ButtonLink>
  ) : null;
  return (
    <SoloCard {...shell}>
      <StatusCard actions={action === undefined ? goOn : action} {...card} />
    </SoloCard>
  );
}

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { WayBack } from "@/features/portal/shell/frame/back-bar";
import { BackButton } from "@/features/portal/shell/frame/back-bar";

interface PortalPageHeadProps {
  /** At most two buttons, the main one last. */
  actions?: React.ReactNode;
  /** The page above this one. */
  back?: WayBack;
  children?: React.ReactNode;
  title: React.ReactNode;
}

/** What a page of the portal is about, in one line and one sentence. */
export function PortalPageHead({
  actions,
  back,
  children,
  title,
}: PortalPageHeadProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 items-start gap-3">
        {back ? <BackButton {...back} /> : null}
        <div className="flex min-w-0 flex-col gap-1.5">
          <Heading className="text-balance" level={1} size="heading-1">
            {title}
          </Heading>
          {children ? (
            <Text as="p" className="text-pretty" tone="muted">
              {children}
            </Text>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

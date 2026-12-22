import { Heading, Text } from "@ctrl-ui/react/ui/typography";

interface PortalPageHeadProps {
  /** At most two buttons, the main one last. */
  actions?: React.ReactNode;
  children?: React.ReactNode;
  title: React.ReactNode;
}

/** What a page of the portal is about, in one line and one sentence. */
export function PortalPageHead({
  actions,
  children,
  title,
}: PortalPageHeadProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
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
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

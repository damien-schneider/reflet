import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { MarketingContainer } from "@/components/marketing/marketing-container";

interface GroupCardProps {
  /** `GroupItem`s. */
  children: ReactNode;
  description: string;
  id: string;
  title: string;
}

/** What a group is on the left, everything in it on one raised card. */
export function GroupCard({
  children,
  description,
  id,
  title,
}: GroupCardProps) {
  const titleId = `${id}-title`;
  return (
    <section aria-labelledby={titleId} className="scroll-mt-20" id={id}>
      <MarketingContainer className="grid gap-x-16 gap-y-6 pb-14 lg:grid-cols-[22.5rem_minmax(0,1fr)] lg:pb-18">
        <div className="flex flex-col gap-2.5 lg:pt-1">
          <Heading id={titleId} level={2} size="heading-2">
            {title}
          </Heading>
          <Text
            as="p"
            className="max-w-sm text-pretty"
            size="label"
            tone="muted"
          >
            {description}
          </Text>
        </div>
        <ul className="bg-card shadow-raised grid gap-x-10 gap-y-9 rounded-2xl p-6 sm:p-8 sm:pb-9 md:grid-cols-2">
          {children}
        </ul>
      </MarketingContainer>
    </section>
  );
}

"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@ctrl-ui/react/ui/sheet";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Users } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { CommandRow } from "@/components/developer/command-row";
import { ArrowLink } from "@/components/list/arrow-link";
import { SearchField } from "@/components/list/search-field";
import { SubscriberList } from "@/features/changelog/components/subscribers/subscriber-list";
import type { SubscriberCount } from "@/features/changelog/lib/releases/release-copy";
import { peopleText } from "@/features/changelog/lib/releases/release-copy";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { wordFor } from "@/lib/count-words";
import { BASE_URL } from "@/lib/seo-config";

const SEARCH_DELAY_MS = 250;

interface SubscribersSheetProps {
  isPublic: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
  subscribers: SubscriberCount;
}

function audienceSentence({
  emailsEnabled,
  isPartial,
  subscriberCount,
}: SubscriberCount): string {
  const people = peopleText(subscriberCount, isPartial);
  if (!emailsEnabled) {
    return `${people} subscribed. They get nothing yet: release emails need Pro.`;
  }
  return subscriberCount === 0
    ? "Everyone here gets an email when a release goes out."
    : `${people} ${wordFor(subscriberCount, "gets", "get")} an email when a release goes out.`;
}

function SheetContents({
  isPublic,
  organizationId,
  orgSlug,
}: Omit<SubscribersSheetProps, "subscribers">) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DELAY_MS);
  const links = changelogLinks(orgSlug);
  return (
    <SheetBody className="gap-6">
      {isPublic ? (
        <div className="flex flex-col items-start gap-2">
          <Text as="p" size="label" weight="medium">
            People subscribe on your changelog
          </Text>
          <CommandRow
            className="self-stretch"
            command={`${BASE_URL}${links.public}`}
            copyLabel="Copy the link to your changelog"
          />
          <ArrowLink href={links.embed}>Put it inside your product</ArrowLink>
        </div>
      ) : (
        <Text as="p" tone="muted">
          Your workspace is private, so nobody outside your team can subscribe.
        </Text>
      )}
      <div className="flex flex-col gap-3">
        <SearchField
          className="sm:w-full"
          label="Search subscribers"
          onValueChange={setSearch}
          value={search}
        />
        <SubscriberList
          organizationId={organizationId}
          search={debouncedSearch}
        />
      </div>
    </SheetBody>
  );
}

/** Admins only: these are the addresses of customers. */
export function SubscribersSheet({
  subscribers,
  ...contents
}: SubscribersSheetProps) {
  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button variant="ghost">
            <Users aria-hidden="true" />
            Subscribers
          </Button>
        }
      />
      <SheetContent className="w-full max-w-md" showCloseButton>
        <SheetHeader>
          <SheetTitle>Subscribers</SheetTitle>
          <SheetDescription>{audienceSentence(subscribers)}</SheetDescription>
        </SheetHeader>
        <SheetContents {...contents} />
      </SheetContent>
    </Sheet>
  );
}

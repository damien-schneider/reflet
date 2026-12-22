"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  CaretRightIcon,
  ChatCircleIcon,
  EnvelopeSimpleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { PersonFact } from "@/components/person/person-facts";
import { PersonFacts } from "@/components/person/person-facts";
import { TrustChip } from "@/components/person/trust-chip";
import type { Person, PersonTrust } from "@/lib/person";
import { personFirstName, personName, trustLabel } from "@/lib/person";

export interface PersonCount {
  href?: string;
  /** "6 requests". The caller owns the plural. */
  label: string;
}

function PersonCounts({ counts }: { counts: readonly PersonCount[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1">
      {counts.map((count) => (
        <li key={count.label}>
          {count.href ? (
            <ButtonLink
              render={<Link href={count.href} />}
              size="sm"
              variant="link"
            >
              {count.label}
              <CaretRightIcon aria-hidden="true" />
            </ButtonLink>
          ) : (
            <Text as="span" size="label" tone="muted" weight="medium">
              {count.label}
            </Text>
          )}
        </li>
      ))}
    </ul>
  );
}

interface PersonCardActionsProps {
  onMessage?: () => void;
  person: Person;
  primaryAction?: { href: string; label: string };
}

function PersonCardActions({
  onMessage,
  person,
  primaryAction,
}: PersonCardActionsProps) {
  const messageLabel = `Write to ${personFirstName(person) ?? "this person"}`;
  return (
    <div className="flex gap-2">
      {primaryAction ? (
        <ButtonLink
          className="flex-1"
          render={<Link href={primaryAction.href} />}
          size="sm"
          variant="surface"
        >
          {primaryAction.label}
        </ButtonLink>
      ) : null}
      {onMessage ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                aria-label={messageLabel}
                iconOnly
                onClick={onMessage}
                size="sm"
                variant="surface"
              />
            }
          >
            <ChatCircleIcon aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>{messageLabel}</TooltipContent>
        </Tooltip>
      ) : null}
    </div>
  );
}

interface PersonCardProps extends PersonCardActionsProps {
  className?: string;
  /** Requests, conversations and votes, each linking to its list. */
  counts?: readonly PersonCount[];
  facts?: readonly PersonFact[];
  /** A menu for the corner. */
  menu?: ReactNode;
  /** How a reply reaches them, from the delivery rules. Never guess it. */
  reach?: string;
  /** Under the name: a role and company. The email when left out. */
  subtitle?: string;
  trust: PersonTrust;
}

/** Everything Reflet can prove about somebody, and how far to trust it. */
export function PersonCard({
  className,
  counts = [],
  facts = [],
  menu,
  onMessage,
  person,
  primaryAction,
  reach,
  subtitle,
  trust,
}: PersonCardProps) {
  const name = personName(person);
  const contact = subtitle ?? person.email ?? "No email";
  return (
    <article
      aria-label={name}
      className={cn("flex w-full flex-col gap-4 p-5", className)}
    >
      <header className="flex flex-col gap-3">
        <div className="flex items-start justify-between">
          <PersonAvatar person={person} size={52} />
          {menu}
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-x-2.5">
            <Text
              className="min-w-0 break-words"
              size="body-lg"
              weight="semibold"
            >
              {name}
            </Text>
            <TrustChip
              label={name === trustLabel(trust) ? "Not signed in" : undefined}
              trust={trust}
            />
          </div>
          {contact === name ? null : (
            <Text className="break-words" size="label" tone="muted">
              {contact}
            </Text>
          )}
        </div>
      </header>
      <PersonFacts facts={facts} name={person.name} trust={trust} />
      {counts.length > 0 ? <PersonCounts counts={counts} /> : null}
      {reach ? (
        <div className="flex gap-2">
          <EnvelopeSimpleIcon
            aria-hidden="true"
            className="text-muted-foreground mt-0.75 size-3.5 shrink-0"
          />
          <Text size="label" tone="muted">
            {reach}
          </Text>
        </div>
      ) : null}
      {primaryAction || onMessage ? (
        <PersonCardActions
          onMessage={onMessage}
          person={person}
          primaryAction={primaryAction}
        />
      ) : null}
    </article>
  );
}

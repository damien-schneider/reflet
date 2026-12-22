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
  /** For a list that opens right here, in a sheet. */
  onClick?: () => void;
}

function PersonCountItem({ href, label, onClick }: PersonCount) {
  const content = (
    <>
      {label}
      <CaretRightIcon aria-hidden="true" />
    </>
  );
  if (href) {
    return (
      <ButtonLink render={<Link href={href} />} size="sm" variant="link">
        {content}
      </ButtonLink>
    );
  }
  return onClick ? (
    <Button data-leaves-card onClick={onClick} size="sm" variant="link">
      {content}
    </Button>
  ) : (
    <Text as="span" size="label" tone="muted" weight="medium">
      {label}
    </Text>
  );
}

function PersonCounts({ counts }: { counts: readonly PersonCount[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1">
      {counts.map((count) => (
        <li key={count.label}>
          <PersonCountItem {...count} />
        </li>
      ))}
    </ul>
  );
}

/** A link where there is a page to go to, a button where a sheet opens. */
type PrimaryAction =
  { href: string; label: string } | { label: string; onClick: () => void };

function PrimaryButton({ action }: { action: PrimaryAction }) {
  return "href" in action ? (
    <ButtonLink
      className="flex-1"
      render={<Link href={action.href} />}
      size="sm"
      variant="surface"
    >
      {action.label}
    </ButtonLink>
  ) : (
    <Button
      className="flex-1"
      data-leaves-card
      onClick={action.onClick}
      size="sm"
      variant="surface"
    >
      {action.label}
    </Button>
  );
}

interface PersonCardActionsProps {
  onMessage?: () => void;
  person: Person;
  primaryAction?: PrimaryAction;
}

function PersonCardActions({
  onMessage,
  person,
  primaryAction,
}: PersonCardActionsProps) {
  const messageLabel = `Write to ${personFirstName(person) ?? "this person"}`;
  return (
    <div className="flex gap-2">
      {primaryAction ? <PrimaryButton action={primaryAction} /> : null}
      {onMessage ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                aria-label={messageLabel}
                data-leaves-card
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

interface PersonCardHeadProps {
  menu?: ReactNode;
  person: Person;
  subtitle?: string;
  title?: string;
  trust: PersonTrust;
}

function PersonCardHead({
  menu,
  person,
  subtitle,
  title,
  trust,
}: PersonCardHeadProps) {
  const name = title ?? personName(person);
  const contact = subtitle ?? person.email ?? "No email";
  return (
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
  );
}

function PersonReach({ reach }: { reach: string }) {
  return (
    <div className="flex gap-2">
      <EnvelopeSimpleIcon
        aria-hidden="true"
        className="text-muted-foreground mt-0.75 size-3.5 shrink-0"
      />
      <Text size="label" tone="muted">
        {reach}
      </Text>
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
  /** What to call somebody who gave no name: "Visitor on /pricing". */
  title?: string;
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
  title,
  trust,
}: PersonCardProps) {
  return (
    <article
      aria-label={title ?? personName(person)}
      className={cn("flex w-full flex-col gap-4 p-5", className)}
    >
      <PersonCardHead
        menu={menu}
        person={person}
        subtitle={subtitle}
        title={title}
        trust={trust}
      />
      <PersonFacts facts={facts} name={person.name} trust={trust} />
      {counts.length > 0 ? <PersonCounts counts={counts} /> : null}
      {reach ? <PersonReach reach={reach} /> : null}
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

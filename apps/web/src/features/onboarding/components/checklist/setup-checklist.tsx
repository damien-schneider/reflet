"use client";

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ctrl-ui/react/ui/accordion";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useState } from "react";
import { FirstRequestStep } from "@/features/onboarding/components/checklist/first-request-step";
import { LinkStep } from "@/features/onboarding/components/checklist/link-step";
import { LogoStep } from "@/features/onboarding/components/checklist/logo-step";
import { PortalStep } from "@/features/onboarding/components/checklist/portal-step";
import { StepMark } from "@/features/onboarding/components/checklist/step-mark";
import type {
  SetupFacts,
  SetupStep,
  SetupStepId,
} from "@/features/onboarding/lib/setup-steps";
import {
  countDone,
  currentStepId,
  setupSteps,
} from "@/features/onboarding/lib/setup-steps";
import { portalAddress } from "@/features/project/lib/root-domain";

interface SetupChecklistProps {
  facts: SetupFacts;
  org: MemberOrganization;
}

const stepContent = (
  id: SetupStepId,
  { facts, org }: SetupChecklistProps
): React.ReactNode => {
  const base = `/dashboard/${org.slug}`;
  return {
    invite: (
      <LinkStep action="Open members" href={`${base}/project/members`}>
        They answer, plan and write with you, each under their own name.
      </LinkStep>
    ),
    logo: <LogoStep org={org} />,
    portal: <PortalStep org={org} />,
    release: (
      <LinkStep action="Write a release" href={`${base}/changelog/new`}>
        Say what changed in your own words. It shows on your changelog the
        moment you publish it.
      </LinkStep>
    ),
    request: <FirstRequestStep first={facts.firstRequest} org={org} />,
    widget: (
      <LinkStep action="See how to add it" href={`${base}/in-app`}>
        People tell you what they need without leaving your product. One
        snippet, and this ticks itself when the first page loads it.
      </LinkStep>
    ),
    workspace: (
      <Text as="p" className="wrap-anywhere" tone="muted">
        {org.name} lives at {portalAddress(org.slug)}.
      </Text>
    ),
  }[id];
};

function StepRow({
  content,
  step: { id, label, state },
}: {
  content: React.ReactNode;
  step: SetupStep;
}) {
  return (
    <AccordionItem value={id}>
      <AccordionTrigger headingLevel={3}>
        <span className="flex min-w-0 items-center gap-3">
          <StepMark state={state} />
          <Text
            as="span"
            size="heading-3"
            tone={state === "done" ? "muted" : "foreground"}
            weight={state === "current" ? "semibold" : "normal"}
          >
            {label}
          </Text>
        </span>
      </AccordionTrigger>
      <AccordionPanel>
        <div className="ps-8 pt-1 pb-2">{content}</div>
      </AccordionPanel>
    </AccordionItem>
  );
}

/** What gets a workspace going. Each step ticks itself when it happened. */
export function SetupChecklist({ facts, org }: SetupChecklistProps) {
  const steps = setupSteps(facts);
  /** Stays open when it is done: the next step does not push it away. */
  const [first] = useState(() => currentStepId(steps));

  return (
    <section
      aria-labelledby="setup-title"
      className="flex w-full max-w-120 flex-col gap-4"
    >
      <header className="flex items-baseline justify-between gap-3">
        <Heading id="setup-title" level={2} size="heading-2">
          Getting started
        </Heading>
        <Text as="span" role="status" tone="muted" weight="medium">
          {countDone(steps)} of {steps.length}
          <span className="sr-only"> done</span>
        </Text>
      </header>
      {currentStepId(steps) ? null : (
        <Text as="p" className="text-pretty" tone="muted">
          Everything is set up. This list leaves the menu when you are done with
          it.
        </Text>
      )}
      <Accordion
        className="[--cui-accordion-item-border-width:0px]"
        defaultValue={first ? [first] : []}
      >
        {steps.map((step) => (
          <StepRow
            content={stepContent(step.id, { facts, org })}
            key={step.id}
            step={step}
          />
        ))}
      </Accordion>
    </section>
  );
}

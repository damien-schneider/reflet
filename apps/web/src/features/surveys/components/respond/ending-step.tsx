import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { CheckIcon } from "@phosphor-icons/react";
import type { SurveyEnding } from "@reflet/survey-core";
import { safeLinkUrl } from "@reflet/survey-core";
import { useEffect, useRef } from "react";
import { ArrowLink } from "@/components/list/arrow-link";

/** The answers are in. The words are the team's. */
export function EndingStep({
  ending,
  portal,
}: {
  ending: SurveyEnding;
  /** Where to look next, when the workspace has a public portal. */
  portal?: { href: string; name: string };
}) {
  const headingRef = useRef<HTMLDivElement>(null);
  const href = safeLinkUrl(ending.buttonUrl);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      aria-labelledby="survey-ending"
      className="motion-safe:animate-in motion-safe:fade-in-0 flex flex-col items-start gap-6"
    >
      <span className="bg-primary text-primary-foreground grid size-12 place-items-center rounded-full">
        <CheckIcon aria-hidden="true" className="size-6" weight="bold" />
      </span>
      <div
        className="flex flex-col gap-2.5 outline-none"
        ref={headingRef}
        tabIndex={-1}
      >
        <Heading
          className="text-balance"
          id="survey-ending"
          level={1}
          size="heading-1"
        >
          {ending.title}
        </Heading>
        {ending.description ? (
          <Text className="whitespace-pre-line" size="body-lg" tone="muted">
            {ending.description}
          </Text>
        ) : null}
      </div>
      {href ? (
        <ButtonLink
          href={href}
          rel="noopener noreferrer"
          size="lg"
          variant="solid"
        >
          {ending.buttonLabel ?? "Continue"}
        </ButtonLink>
      ) : null}
      {portal ? (
        <ArrowLink href={portal.href}>
          See what {portal.name} is working on
        </ArrowLink>
      ) : null}
    </section>
  );
}

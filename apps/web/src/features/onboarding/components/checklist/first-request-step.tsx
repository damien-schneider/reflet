"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import Link from "next/link";
import { useId } from "react";
import { requestHref } from "@/features/feedback/workspace/request-links";
import { useFirstRequest } from "@/features/onboarding/hooks/use-first-request";
import type { SetupFacts } from "@/features/onboarding/lib/setup-steps";
import { submitWith } from "@/lib/submit-with";

interface FirstRequestStepProps {
  first: SetupFacts["firstRequest"];
  org: MemberOrganization;
}

/** What a customer said lately, typed once, is a request like any other. */
export function FirstRequestStep({ first, org }: FirstRequestStepProps) {
  const inputId = useId();
  const { add, added, change, isAdding, problem, title } = useFirstRequest(
    org._id
  );
  const shown = added ?? first;

  const handleSubmit = () => {
    add();
  };

  return (
    <form
      className="flex flex-col gap-3"
      noValidate
      onSubmit={submitWith(handleSubmit)}
    >
      <Field className="w-full max-w-none" invalid={Boolean(problem)}>
        <FieldLabel htmlFor={inputId}>
          {shown
            ? "What else did somebody ask for?"
            : "What did a customer ask you for lately?"}
        </FieldLabel>
        <div className="flex w-full gap-2 max-sm:flex-col">
          <div className="min-w-0 flex-1">
            <Input
              autoComplete="off"
              id={inputId}
              onChange={(event) => change(event.target.value)}
              placeholder="Export the report as CSV"
              value={title}
            />
          </div>
          <Button
            disabled={isAdding}
            focusableWhenDisabled
            type="submit"
            variant="solid"
          >
            {isAdding ? <Spinner data-icon="inline-start" size="xs" /> : null}
            Add request
          </Button>
        </div>
        {problem ? <FieldError match>{problem}</FieldError> : null}
      </Field>
      <Text
        as="p"
        className="min-h-lh text-pretty wrap-anywhere"
        role="status"
        tone="muted"
      >
        {shown ? (
          <>
            On your list:{" "}
            <TextLink render={<Link href={requestHref(org.slug, shown.id)} />}>
              {shown.title}
            </TextLink>
          </>
        ) : (
          "It goes on your list of requests, where the team can answer, plan and ship it."
        )}
      </Text>
    </form>
  );
}

"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { useState } from "react";
import type {
  Identity,
  Stack,
} from "@/features/homepage/components/developers/code-samples";
import {
  appSample,
  STACKS,
  serverSample,
} from "@/features/homepage/components/developers/code-samples";
import { CodeView } from "@/features/homepage/components/developers/code-view";
import { IdentityLadder } from "@/features/homepage/components/developers/identity-ladder";

const SERVER_NOTES: Record<Identity, string> = {
  named:
    "Nothing to add. A browser can claim any name, so votes and comments wait for a signature.",
  nobody: "Nothing to add. Reports arrive without a name.",
  signed:
    "Sign the user with your secret key. A browser can’t pretend to be someone else.",
};

const STACK_NOTES: Record<Stack, string> = {
  react:
    "Users can draw on the screenshot and point at an element. The report carries its component and source line.",
  script:
    "For Vue, Rails, Django, WordPress or plain HTML. Report, screenshot and board, without drawing on the screenshot.",
};

function StackSwitch({
  onSelect,
  stack,
}: {
  onSelect: (stack: Stack) => void;
  stack: Stack;
}) {
  return (
    <fieldset className="-mr-2 flex">
      <legend className="sr-only">What is your app built with?</legend>
      {STACKS.map((entry) => (
        <Button
          active={entry.stack === stack}
          aria-pressed={entry.stack === stack}
          key={entry.stack}
          onClick={() => onSelect(entry.stack)}
          variant="quiet"
        >
          {entry.label}
        </Button>
      ))}
    </fieldset>
  );
}

function CodeStep({
  action,
  children,
  note,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  note: string;
  title: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <Heading level={3} size="heading-3">
            {title}
          </Heading>
          {action}
        </div>
        <Text as="p" className="min-h-[3.1em] max-w-md" tone="muted">
          {note}
        </Text>
      </div>
      {children}
    </div>
  );
}

/** Pick a stack and who reports: the code is always the code to paste. */
export function IntegrationCode() {
  const [stack, setStack] = useState<Stack>("react");
  const [identity, setIdentity] = useState<Identity>("signed");
  const server = serverSample(identity);

  return (
    <div className="flex flex-col gap-10 lg:gap-12">
      <IdentityLadder identity={identity} onSelect={setIdentity} />
      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-2">
        <CodeStep
          action={<StackSwitch onSelect={setStack} stack={stack} />}
          note={STACK_NOTES[stack]}
          title="In your app"
        >
          <CodeView
            code={appSample(stack, identity)}
            copyLabel="Copy the code for your app"
            language={stack === "react" ? "tsx" : "html"}
          />
        </CodeStep>
        <CodeStep note={SERVER_NOTES[identity]} title="On your server">
          {server ? (
            <CodeView
              code={server}
              copyLabel="Copy the code for your server"
              language="ts"
            />
          ) : (
            <span className="border-line text-muted-foreground flex min-h-24 items-center rounded-xl border border-dashed px-5">
              <Text>No server code</Text>
            </span>
          )}
        </CodeStep>
      </div>
    </div>
  );
}

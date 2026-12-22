"use client";

import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { useState } from "react";
import { CodeSnippet } from "@/components/developer/code-snippet";
import { CopyPrompt } from "@/components/developer/copy-prompt";
import { TextMenu } from "@/components/list/text-menu";
import { scriptTag } from "@/features/in-app/lib/install-snippets";
import type { OrgPublicKey } from "@/features/surveys/hooks/survey/use-org-public-key";
import { useOrgPublicKey } from "@/features/surveys/hooks/survey/use-org-public-key";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { generateSurveySetupPrompt } from "@/features/surveys/lib/generate-survey-setup-prompt";
import type { TriggerCall } from "@/features/surveys/lib/survey-install-snippets";
import {
  PUBLIC_KEY_PLACEHOLDER,
  reactSdkSnippet,
  scriptTriggerSnippet,
  sdkTriggerSnippet,
  triggerCallOf,
} from "@/features/surveys/lib/survey-install-snippets";

type InstallWay = "script" | "sdk";

const WAYS = [
  { label: "React", value: "sdk" },
  { label: "any website", value: "script" },
] as const satisfies readonly { label: string; value: InstallWay }[];

const SNIPPETS = {
  script: {
    call: scriptTriggerSnippet,
    setup: scriptTag,
    setupTitle: "In the HTML of every page, before </body>",
  },
  sdk: {
    call: sdkTriggerSnippet,
    setup: reactSdkSnippet,
    setupTitle: "Once, near the root of your app",
  },
} as const;

const callTitle = ({ method }: TriggerCall): string =>
  method === "track" ? "Where the event happens" : "Where you want it to show";

function MissingKeyNote({ publicKey }: { publicKey: OrgPublicKey }) {
  if (publicKey.status !== "missing") {
    return null;
  }
  const { canManageKeys, orgSlug } = publicKey;
  return (
    <Text as="p" className="text-pretty" size="label" tone="warning">
      Replace{" "}
      <Text as="code" mono size="label">
        {PUBLIC_KEY_PLACEHOLDER}
      </Text>{" "}
      with your public key.{" "}
      {canManageKeys && orgSlug ? (
        <TextLink
          render={<Link href={`/dashboard/${orgSlug}/project/api-keys`} />}
        >
          Create one in Keys
        </TextLink>
      ) : (
        "Ask an admin for it."
      )}
    </Text>
  );
}

/** Showing the survey inside a product: by an agent, or by hand. */
export function InAppInstall({ survey }: { survey: FlowSurvey }) {
  const publicKey = useOrgPublicKey(survey.organizationId);
  const [way, setWay] = useState<InstallWay>("sdk");
  const key =
    publicKey.status === "ready" ? publicKey.publicKey : PUBLIC_KEY_PLACEHOLDER;
  const call = triggerCallOf(survey);
  const snippets = SNIPPETS[way];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <Text as="p" tone="foreground" weight="medium">
          Show it in your app
        </Text>
        <Text as="p" className="text-pretty" size="label" tone="muted">
          Install Reflet once. After that, every live survey shows when its
          trigger fires.
        </Text>
      </div>
      <CopyPrompt
        prompt={generateSurveySetupPrompt({ publicKey: key, survey })}
      />
      <div className="flex flex-wrap items-center gap-x-1 pt-1">
        <Text size="label" tone="muted">
          Or by hand, in
        </Text>
        <TextMenu
          align="start"
          label="Your app is"
          onValueChange={setWay}
          options={WAYS}
          value={way}
        />
      </div>
      <CodeSnippet
        code={snippets.setup(key)}
        copyLabel="Copy the setup"
        title={snippets.setupTitle}
      />
      {call ? (
        <CodeSnippet
          code={snippets.call(call)}
          copyLabel="Copy the call"
          title={callTitle(call)}
        />
      ) : null}
      <MissingKeyNote publicKey={publicKey} />
    </section>
  );
}

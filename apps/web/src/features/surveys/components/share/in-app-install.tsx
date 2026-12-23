"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { CodeSnippet } from "@/components/developer/code-snippet";
import { CopyPrompt } from "@/components/developer/copy-prompt";
import { TextMenu } from "@/components/list/text-menu";
import { KeyGate } from "@/features/in-app/components/install/key-gate";
import { useInstallKey } from "@/features/in-app/hooks/use-install-key";
import { scriptTag } from "@/features/in-app/lib/install-snippets";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { generateSurveySetupPrompt } from "@/features/surveys/lib/generate-survey-setup-prompt";
import type { TriggerCall } from "@/features/surveys/lib/survey-install-snippets";
import {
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

function Setup({
  publicKey,
  survey,
}: {
  publicKey: string;
  survey: FlowSurvey;
}) {
  const [way, setWay] = useState<InstallWay>("sdk");
  const call = triggerCallOf(survey);
  const snippets = SNIPPETS[way];
  return (
    <>
      <CopyPrompt prompt={generateSurveySetupPrompt({ publicKey, survey })} />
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
        code={snippets.setup(publicKey)}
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
    </>
  );
}

/** Showing the survey inside a product: by an agent, or by hand. */
export function InAppInstall({ survey }: { survey: FlowSurvey }) {
  const { organizationId } = survey;
  const workspace = useQuery(api.organizations.queries.get, {
    id: organizationId,
  });
  const installKey = useInstallKey({
    isAdmin: isWorkspaceAdmin(workspace?.role),
    organizationId,
  });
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
      <KeyGate
        installKey={workspace ? installKey : { state: "loading" }}
        keysHref={`/dashboard/${workspace?.slug ?? ""}/project/api-keys`}
      >
        {(publicKey) => <Setup publicKey={publicKey} survey={survey} />}
      </KeyGate>
    </section>
  );
}

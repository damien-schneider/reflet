"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { generateSetupPrompt } from "reflet-cli/prompt";
import { CodeSnippet } from "@/components/developer/code-snippet";
import { CommandRow } from "@/components/developer/command-row";
import { CopyPrompt } from "@/components/developer/copy-prompt";
import { ArrowLink } from "@/components/list/arrow-link";
import { TextMenu } from "@/components/list/text-menu";
import { KeyGate } from "@/features/in-app/components/install/key-gate";
import type { InstallKey } from "@/features/in-app/hooks/use-install-key";
import type { InstallTarget } from "@/features/in-app/lib/install-snippets";
import {
  COMMAND_EFFECTS,
  INSTALL_TARGETS,
  installCommand,
  scriptTag,
} from "@/features/in-app/lib/install-snippets";

function ByHand({ publicKey }: { publicKey: string }) {
  const [target, setTarget] = useState<InstallTarget>("next");
  return (
    <div className="flex flex-col gap-2 pt-1">
      <div className="flex flex-wrap items-center gap-x-1.5">
        <Text size="label" tone="muted">
          {target === "script" ? "Or paste one tag into" : "Or run it in"}
        </Text>
        <TextMenu
          align="start"
          label="Your app is"
          onValueChange={setTarget}
          options={INSTALL_TARGETS}
          value={target}
        />
      </div>
      {target === "script" ? (
        <CodeSnippet
          code={scriptTag(publicKey)}
          copyLabel="Copy the script tag"
          title="In the HTML of every page, before </body>"
        />
      ) : (
        <>
          <CommandRow
            command={installCommand(publicKey)}
            copyLabel="Copy install command"
          />
          <Text as="p" className="text-pretty" size="label" tone="muted">
            {COMMAND_EFFECTS[target]}
          </Text>
        </>
      )}
      <div className="flex">
        <ArrowLink href="/docs/widget/floating-feedback">
          Read the setup guide
        </ArrowLink>
      </div>
    </div>
  );
}

interface AddWidgetStepProps {
  installKey: InstallKey;
  keysHref: string;
}

/** The prompt, the command or the code, each with the real key in it. */
export function AddWidgetStep({ installKey, keysHref }: AddWidgetStepProps) {
  return (
    <KeyGate installKey={installKey} keysHref={keysHref}>
      {(publicKey) => (
        <>
          <CopyPrompt prompt={generateSetupPrompt(publicKey)} />
          <ByHand publicKey={publicKey} />
        </>
      )}
    </KeyGate>
  );
}

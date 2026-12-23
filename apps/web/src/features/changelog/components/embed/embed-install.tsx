"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { CodeSnippet } from "@/components/developer/code-snippet";
import { CommandRow } from "@/components/developer/command-row";
import { CopyPrompt } from "@/components/developer/copy-prompt";
import { ArrowLink } from "@/components/list/arrow-link";
import { TextMenu } from "@/components/list/text-menu";
import { SectionHead } from "@/components/page/section/section-head";
import type { EmbedTarget } from "@/features/changelog/lib/embed/embed-code";
import {
  buttonCode,
  EMBED_TARGETS,
  embedPrompt,
  reactCode,
  scriptTag,
} from "@/features/changelog/lib/embed/embed-code";
import type { WidgetLook } from "@/features/changelog/lib/embed/widget-look";
import { KeyGate } from "@/features/in-app/components/install/key-gate";
import { useInstallKey } from "@/features/in-app/hooks/use-install-key";
import { useProjectContext } from "@/features/project/components/project-context";

interface ByHandProps {
  look: WidgetLook;
  publicKey: string;
}

function WidgetCode({
  look,
  publicKey,
  target,
}: ByHandProps & { target: EmbedTarget }) {
  if (target === "script") {
    return (
      <CodeSnippet
        code={scriptTag(look, publicKey)}
        copyLabel="Copy the script tag"
        title="In the HTML of every page, before </body>"
      />
    );
  }
  return (
    <>
      <CommandRow
        command="npm install reflet-sdk"
        copyLabel="Copy the install command"
      />
      <CodeSnippet
        code={reactCode(look, publicKey)}
        copyLabel="Copy the component"
        title="Once, in the layout of every page"
      />
    </>
  );
}

function ByHand({ look, publicKey }: ByHandProps) {
  const [target, setTarget] = useState<EmbedTarget>("react");
  return (
    <div className="flex flex-col gap-2 pt-1">
      <div className="flex flex-wrap items-center gap-x-1.5">
        <Text size="label" tone="muted">
          Or add it yourself to
        </Text>
        <TextMenu
          align="start"
          label="Your product is"
          onValueChange={setTarget}
          options={EMBED_TARGETS}
          value={target}
        />
      </div>
      {look.mode === "trigger" ? (
        <CodeSnippet
          code={buttonCode(target)}
          copyLabel="Copy the button"
          title="Where people look for news"
        />
      ) : null}
      <WidgetCode look={look} publicKey={publicKey} target={target} />
      <div className="flex">
        <ArrowLink href="/docs/widget/changelog-widget">
          Read about every option
        </ArrowLink>
      </div>
    </div>
  );
}

/** The look that was picked, as a prompt or as code. */
export function EmbedInstall({ look }: { look: WidgetLook }) {
  const { isAdmin, organizationId, orgSlug } = useProjectContext();
  const installKey = useInstallKey({ isAdmin, organizationId });
  return (
    <section aria-labelledby="embed-install" className="flex flex-col gap-4">
      <SectionHead id="embed-install" title="Put it in your product" />
      <KeyGate
        installKey={installKey}
        keysHref={`/dashboard/${orgSlug}/project/api-keys`}
      >
        {(publicKey) => (
          <>
            <CopyPrompt prompt={embedPrompt(look, publicKey)} />
            <ByHand look={look} publicKey={publicKey} />
          </>
        )}
      </KeyGate>
    </section>
  );
}

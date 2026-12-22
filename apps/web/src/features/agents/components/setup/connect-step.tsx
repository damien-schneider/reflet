"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Key } from "@phosphor-icons/react";
import { CommandRow } from "@/components/developer/command-row";
import type { CliKey } from "@/features/agents/hooks/use-cli-key";
import { momentLabel } from "@/lib/moment-label";

const COMMAND = "npx reflet-cli login --api-key";
const PLACEHOLDER = "fb_sec_…";

/** What a person needs to know before asking for one more key. */
export function connectLine({ count, lastUsedAt }: CliKey): string {
  if (!count) {
    return "Generate a key, then run the login command. It stores the key in ~/.reflet/config.json.";
  }
  const used = lastUsedAt
    ? `last used ${momentLabel(lastUsedAt).replace("Today", "today").replace("Yesterday", "yesterday")}`
    : "not used yet";
  return `This workspace already has a CLI key, ${used}. A secret shows only once, so generate one more for a new machine.`;
}

function FreshCommand({ cliKey, secret }: { cliKey: CliKey; secret: string }) {
  return (
    <>
      <CommandRow
        command={`${COMMAND} ${secret}`}
        copyLabel="Copy login command"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button onClick={cliKey.dismissSecret} size="xs" variant="surface">
          I ran it
        </Button>
        <Text size="caption" tone="warning">
          The key is in the command and won’t show again.
        </Text>
      </div>
    </>
  );
}

/** Logs a terminal in. The key lands in the command, ready to paste. */
export function ConnectStep({ cliKey }: { cliKey: CliKey }) {
  if (cliKey.secret) {
    return <FreshCommand cliKey={cliKey} secret={cliKey.secret} />;
  }
  return (
    <>
      <div className="bg-well flex min-h-11 items-center rounded-lg px-4">
        <Text
          as="code"
          className="wrap-anywhere"
          mono
          size="label"
          tone="muted"
        >
          {COMMAND} {PLACEHOLDER}
        </Text>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          disabled={cliKey.isGenerating}
          focusableWhenDisabled
          onClick={cliKey.generate}
          size="xs"
          variant={cliKey.count === 0 ? "solid" : "surface"}
        >
          {cliKey.isGenerating ? (
            <Spinner aria-hidden="true" size="xs" />
          ) : (
            <Key aria-hidden="true" />
          )}
          Generate key
        </Button>
        <Text size="caption" tone="muted">
          In CI or a sandbox, set REFLET_API_KEY instead.
        </Text>
      </div>
    </>
  );
}

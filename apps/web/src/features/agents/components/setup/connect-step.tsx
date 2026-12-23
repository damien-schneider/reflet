"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Key } from "@phosphor-icons/react";
import { CommandRow } from "@/components/developer/command-row";
import type { CliKey } from "@/features/agents/hooks/use-cli-key";

const COMMAND = "npx reflet-cli login --api-key";
const PLACEHOLDER = "fb_sec_…";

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
      <div className="bg-well flex min-h-11 items-center rounded-lg px-4 py-2.5">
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

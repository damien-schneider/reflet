"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { CaretDownIcon, CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { EDITORS } from "@/features/feedback/request/agent/open-agent";
import type { AgentPrompt } from "@/features/feedback/request/agent/use-agent-prompt";

/** One press copies everything. The other ways in are one press further. */
export function AgentMenu({ agent }: { agent: AgentPrompt }) {
  const isCopied = agent.copyState === "copied";
  return (
    <div className="flex items-center gap-1">
      <Button onClick={agent.copyPrompt} size="xs" variant="surface">
        {isCopied ? (
          <CheckIcon aria-hidden="true" />
        ) : (
          <CopyIcon aria-hidden="true" />
        )}
        {isCopied ? "Copied" : "Copy agent prompt"}
      </Button>
      <span className="sr-only" role="status">
        {isCopied ? "Prompt copied" : null}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label="More ways to hand it to an agent"
              iconOnly
              size="xs"
              variant="quiet"
            >
              <CaretDownIcon aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent align="start">
          <DropdownMenuItem onClick={agent.copyCommand}>
            Copy the /reflet command
          </DropdownMenuItem>
          {agent.copyShortPrompt ? (
            <DropdownMenuItem onClick={agent.copyShortPrompt}>
              Copy a shorter prompt
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          {EDITORS.map((editor) => (
            <DropdownMenuItem
              key={editor.id}
              onClick={() => agent.openIn(editor)}
            >
              {editor.label}
            </DropdownMenuItem>
          ))}
          {agent.openWorkspace ? (
            <DropdownMenuItem onClick={agent.openWorkspace}>
              Open in Copilot Workspace
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

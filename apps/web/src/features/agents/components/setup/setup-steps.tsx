"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { AGENT_PROMPT } from "reflet-cli/agent-prompt";
import { CopyButton } from "@/components/copy-button";
import { CommandRow } from "@/components/developer/command-row";
import type { Step } from "@/components/developer/step-list";
import { StepList } from "@/components/developer/step-list";
import { ConnectStep } from "@/features/agents/components/setup/connect-step";
import { useCliKey } from "@/features/agents/hooks/use-cli-key";
import { connectLine } from "@/features/agents/lib/connect-line";
import { useProjectContext } from "@/features/project/components/project-context";

const REPOSITORY_STEPS: readonly Step[] = [
  {
    content: (
      <CommandRow
        command="npx reflet-cli agent install"
        copyLabel="Copy install command"
      />
    ),
    id: "install",
    line: "Run it once in the repository. It writes the workflow to .agents/skills and .claude/skills, where coding agents look.",
    title: "Teach your agent the loop",
  },
  {
    content: (
      <div className="flex">
        <CopyButton
          label="Copy agent prompt"
          text="Copy agent prompt"
          value={AGENT_PROMPT}
          variant="surface"
        />
      </div>
    ),
    id: "ask",
    line: "Type /reflet in Claude Code or $reflet in Codex. Add a request ID to work on that one only. An agent that doesn’t read skills gets the same loop as a prompt.",
    title: "Ask for it",
  },
];

function Setup({ firstStep }: { firstStep: Step }) {
  return (
    <div className="flex flex-col gap-6.5">
      <Text as="p" size="caption" tone="muted" weight="medium">
        Set up once per machine
      </Text>
      <StepList size="sm" steps={[firstStep, ...REPOSITORY_STEPS]} />
    </div>
  );
}

function AdminSetup() {
  const { organizationId } = useProjectContext();
  const cliKey = useCliKey(organizationId);
  return (
    <Setup
      firstStep={{
        content: <ConnectStep cliKey={cliKey} />,
        id: "connect",
        line: connectLine(cliKey),
        title: "Connect the CLI",
      }}
    />
  );
}

export function SetupSteps() {
  const { isAdmin } = useProjectContext();
  if (isAdmin) {
    return <AdminSetup />;
  }
  return (
    <Setup
      firstStep={{
        content: (
          <CommandRow
            command="npx reflet-cli login"
            copyLabel="Copy login command"
          />
        ),
        id: "connect",
        line: "Ask an admin for a secret key, then run this and paste it.",
        title: "Connect the CLI",
      }}
    />
  );
}

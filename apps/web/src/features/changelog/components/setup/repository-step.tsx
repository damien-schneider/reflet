"use client";

import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { CodeSnippet } from "@/components/developer/code-snippet";
import { CopyPrompt } from "@/components/developer/copy-prompt";
import {
  COMMIT_WORDS,
  releaseWorkflow,
  releaseWorkflowPrompt,
  WORKFLOW_PATH,
} from "@/features/changelog/lib/setup/release-workflow";

function CommitWords() {
  return (
    <div className="flex flex-col gap-2">
      <Text as="p" size="label" weight="medium">
        Your commits then say how far the version moves
      </Text>
      <dl className="flex flex-col gap-1">
        {COMMIT_WORDS.map(({ counts, means, word }) => (
          <div
            className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] gap-3"
            key={word}
          >
            <dt>
              <Text mono size="label">
                {word}
              </Text>
            </dt>
            <dd className="contents">
              <Text size="label" tone="muted">
                {means}
              </Text>
              <Text size="label">{counts}</Text>
            </dd>
          </div>
        ))}
      </dl>
      <Text as="p" size="label">
        <TextLink
          href="https://www.conventionalcommits.org"
          rel="noopener noreferrer"
          target="_blank"
        >
          Read about conventional commits
        </TextLink>
      </Text>
    </div>
  );
}

interface RepositoryStepProps {
  branch: string;
  repository: string;
}

/** The one file a release tool needs, for an agent or by hand. */
export function RepositoryStep({ branch, repository }: RepositoryStepProps) {
  return (
    <>
      <Text as="p" className="text-pretty" tone="muted">
        Skip this when Changesets or semantic-release already publishes on
        GitHub. Reflet brings in every published release.
      </Text>
      <CopyPrompt prompt={releaseWorkflowPrompt({ branch, repository })} />
      <CodeSnippet
        code={releaseWorkflow(branch)}
        copyLabel="Copy the workflow file"
        title={WORKFLOW_PATH}
      />
      <CommitWords />
    </>
  );
}

export const WORKFLOW_PATH = ".github/workflows/release-please.yml";

export const COMMIT_WORDS = [
  { counts: "Minor", means: "Something new", word: "feat:" },
  { counts: "Patch", means: "A fix", word: "fix:" },
  { counts: "Major", means: "Something that breaks", word: "feat!:" },
  { counts: "Nothing", means: "Upkeep", word: "chore:" },
] as const;

/** The GitHub Action that opens a release pull request from the commits. */
export const releaseWorkflow = (branch: string): string => `name: Release Please

on:
  push:
    branches:
      - ${branch}

permissions:
  contents: write
  pull-requests: write

jobs:
  release-please:
    runs-on: ubuntu-latest
    steps:
      - uses: googleapis/release-please-action@v4
        with:
          release-type: node
          target-branch: ${branch}
`;

interface PromptOptions {
  branch: string;
  repository: string;
}

/** The same step, for somebody who hands it to a coding agent. */
export const releaseWorkflowPrompt = ({
  branch,
  repository,
}: PromptOptions): string => `Set up automated releases for the repository "${repository}".

If it already publishes GitHub releases with Changesets or semantic-release, change nothing and tell me so: Reflet brings in every release published on GitHub.

Otherwise:

1. Create \`${WORKFLOW_PATH}\` with this content:

\`\`\`yaml
${releaseWorkflow(branch)}\`\`\`

2. If this is not a Node project, change \`release-type\` to the type release-please has for it.
3. Commit it and push it to "${branch}".

release-please reads conventional commits:

${COMMIT_WORDS.map(({ counts, means, word }) => `- \`${word}\` ${means.toLowerCase()}. Version step: ${counts.toLowerCase()}.`).join("\n")}

It uses the token GitHub Actions has built in, so it needs no secret. In the Actions settings of the repository, "Allow GitHub Actions to create and approve pull requests" has to be on.

Reflet needs nothing in the repository: its GitHub App hears about every published release.`;

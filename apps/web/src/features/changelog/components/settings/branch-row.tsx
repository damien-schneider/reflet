"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { TextMenu } from "@/components/list/text-menu";
import { useBranches } from "@/features/changelog/hooks/settings/use-branches";
import { OptionRow } from "@/features/project/components/option-row";
import { useProjectContext } from "@/features/project/components/project-context";

interface BranchRowProps {
  /** Undefined until somebody picks one: GitHub’s own default. */
  branch: string | undefined;
  onChange: (branch: string) => void;
}

/** The branch Reflet reads the commits of. */
export function BranchRow({ branch, onChange }: BranchRowProps) {
  const { isAdmin, organizationId } = useProjectContext();
  const connection = useQuery(api.integrations.github.queries.getConnection, {
    organizationId,
  });
  const branches = useBranches({ isEnabled: isAdmin, organizationId });
  const current = branch ?? connection?.repositoryDefaultBranch ?? "main";
  const names = new Set([current, ...(branches ?? []).map(({ name }) => name)]);

  return (
    <OptionRow
      hint={
        branches === null
          ? "GitHub did not send the list of branches. Reload to try again."
          : "Where Reflet looks for commits when it writes the notes."
      }
      label="Read changes from"
    >
      {branches ? (
        <TextMenu
          label="Read changes from"
          onValueChange={onChange}
          options={[...names].map((name) => ({ label: name, value: name }))}
          value={current}
        />
      ) : (
        <Text mono size="label" tone="muted">
          {current}
        </Text>
      )}
    </OptionRow>
  );
}

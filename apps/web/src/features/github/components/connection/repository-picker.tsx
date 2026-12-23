"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@ctrl-ui/react/ui/combobox";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Globe, Lock } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { Notice } from "@/components/state/notice";
import { useGitHubRepositories } from "@/features/github/hooks/use-github-repositories";
import { runOrToast } from "@/features/github/lib/github-settings-errors";
import type { Repository } from "@/features/github/lib/repository-choice";
import { isRepositoryMatch } from "@/features/github/lib/repository-choice";
import { useProjectContext } from "@/features/project/components/project-context";
import { withPending } from "@/lib/with-pending";

function RepositoryOption({ repository }: { repository: Repository }) {
  const VisibilityIcon = repository.isPrivate ? Lock : Globe;
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <VisibilityIcon
        aria-label={repository.isPrivate ? "Private" : "Public"}
        className="text-muted-foreground size-4 shrink-0"
        role="img"
      />
      <span className="flex min-w-0 flex-col">
        <Text className="truncate">{repository.fullName}</Text>
        {repository.description ? (
          <Text className="truncate" size="caption" tone="muted">
            {repository.description}
          </Text>
        ) : null}
      </span>
    </span>
  );
}

function RepositoryField({
  onChoose,
  repositories,
  value,
}: {
  onChoose: (repository: Repository | null) => void;
  repositories: Repository[];
  value: Repository | null;
}) {
  return (
    <Combobox
      autoHighlight
      filter={isRepositoryMatch}
      items={repositories}
      itemToStringLabel={(repository) => repository.fullName}
      onValueChange={onChoose}
      value={value}
    >
      <ComboboxInput
        aria-label="Repository"
        placeholder="Search your repositories"
      />
      <ComboboxContent>
        <ComboboxList<Repository>>
          {(repository) => (
            <ComboboxItem key={repository.id} value={repository}>
              <RepositoryOption repository={repository} />
            </ComboboxItem>
          )}
        </ComboboxList>
        <ComboboxEmpty>No repository with that name.</ComboboxEmpty>
      </ComboboxContent>
    </Combobox>
  );
}

interface RepositoryPickerProps {
  /** What choosing another repository changes. */
  hint?: React.ReactNode;
  /** Set while another repository is still connected. */
  onCancel?: () => void;
  onDone: () => void;
  submitLabel: string;
}

function CancelButton({ onCancel }: Pick<RepositoryPickerProps, "onCancel">) {
  return onCancel ? (
    <Button onClick={onCancel} variant="ghost">
      Cancel
    </Button>
  ) : null;
}

function useSelectRepository(onDone: () => void) {
  const { organizationId } = useProjectContext();
  const select = useMutation(
    api.integrations.github.mutations.selectRepository
  );
  const [isSaving, setIsSaving] = useState(false);

  const save = async ({ defaultBranch, fullName, id }: Repository) => {
    const isSaved = await withPending(setIsSaving, () =>
      runOrToast(
        () =>
          select({
            defaultBranch,
            organizationId,
            repositoryFullName: fullName,
            repositoryId: id,
          }),
        "Couldn’t connect the repository. Try again."
      )
    );
    if (isSaved) {
      onDone();
    }
  };

  return { isSaving, save };
}

function RepositoryForm({
  hint,
  onCancel,
  onDone,
  repositories,
  submitLabel,
}: RepositoryPickerProps & { repositories: Repository[] }) {
  const { isSaving, save } = useSelectRepository(onDone);
  const [chosen, setChosen] = useState<Repository | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex w-full flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1 basis-64">
          <RepositoryField
            onChoose={setChosen}
            repositories={repositories}
            value={chosen}
          />
        </div>
        <Button
          disabled={!chosen || isSaving}
          focusableWhenDisabled
          onClick={() => chosen && save(chosen)}
          variant="solid"
        >
          {isSaving ? <Spinner aria-hidden="true" size="xs" /> : null}
          {submitLabel}
        </Button>
        <CancelButton onCancel={onCancel} />
      </div>
      {hint ? (
        <Text as="p" className="text-pretty" size="label" tone="muted">
          {hint}
        </Text>
      ) : null}
    </div>
  );
}

export function RepositoryPicker(props: RepositoryPickerProps) {
  const { organizationId } = useProjectContext();
  const { error, isLoading, repositories, retry } =
    useGitHubRepositories(organizationId);

  if (isLoading) {
    return (
      <ListSkeleton label="Asking GitHub for your repositories" shape="table" />
    );
  }
  if (error) {
    return (
      <Notice
        action={
          <span className="flex items-center gap-1">
            <CancelButton onCancel={props.onCancel} />
            <Button onClick={retry} variant="surface">
              Try again
            </Button>
          </span>
        }
        tone="error"
      >
        {error}
      </Notice>
    );
  }
  return <RepositoryForm {...props} repositories={repositories} />;
}

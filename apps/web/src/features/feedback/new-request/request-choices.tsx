"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Label } from "@ctrl-ui/react/ui/label";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import { TagIcon, UserCircleIcon, UserPlusIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useId } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { StageMenu } from "@/components/request/stage/stage-menu";
import { AskerMenu } from "@/features/feedback/new-request/asker-menu";
import type { NewRequest } from "@/features/feedback/new-request/use-new-request";
import { OwnerMenu } from "@/features/feedback/properties/owner-menu";
import { TagMenu } from "@/features/feedback/properties/tag-menu";
import type { WorkspaceRef } from "@/features/feedback/workspace/types";
import { TagMark } from "@/features/tags/tag-mark";
import { personName } from "@/lib/person";

interface ChoiceProps {
  request: Pick<NewRequest, "change" | "draft">;
  workspace: WorkspaceRef;
}

const PILL = "max-w-full";

function AskerChoice({ request, workspace }: ChoiceProps) {
  const { asker } = request.draft;
  return (
    <AskerMenu
      onSelect={(next) => request.change({ asker: next })}
      workspaceId={workspace.id}
    >
      <Button className={PILL} size="sm" variant="surface">
        {asker ? (
          <>
            <PersonAvatar person={asker.person} size={18} />
            <span className="truncate">For {personName(asker.person)}</span>
          </>
        ) : (
          <>
            <UserPlusIcon aria-hidden="true" />
            For a customer
          </>
        )}
      </Button>
    </AskerMenu>
  );
}

function StageChoice({ request, workspace }: ChoiceProps) {
  const stages = useQuery(api.organizations.statuses.list, {
    organizationId: workspace.id,
  });
  const { stage } = request.draft;
  return (
    <StageMenu
      currentId={stage?._id}
      onSelect={(next) => request.change({ stage: next })}
      stages={stages ?? []}
    >
      <Button
        aria-label={stage ? `Stage: ${stage.name}` : "Choose a stage"}
        className={PILL}
        size="sm"
        variant="surface"
      >
        <StageIcon label={null} status={stage?.semanticStatus ?? "open"} />
        <span className="truncate">{stage?.name ?? "Stage"}</span>
      </Button>
    </StageMenu>
  );
}

function OwnerChoice({ request, workspace }: ChoiceProps) {
  const { owner } = request.draft;
  return (
    <OwnerMenu
      currentId={owner?.id ?? null}
      onSelect={(next) => request.change({ owner: next.id ? next : null })}
      workspaceId={workspace.id}
    >
      <Button
        aria-label={owner ? `Owner: ${owner.name}` : "Choose an owner"}
        className={PILL}
        size="sm"
        variant="surface"
      >
        <UserCircleIcon aria-hidden="true" />
        <span className="truncate">{owner?.name ?? "Owner"}</span>
      </Button>
    </OwnerMenu>
  );
}

function TagsChoice({ request, workspace }: ChoiceProps) {
  const { tags } = request.draft;
  const [first] = tags;
  return (
    <TagMenu
      onToggle={(tag, isOn) =>
        request.change({
          tags: isOn
            ? [...tags, tag]
            : tags.filter(({ _id }) => _id !== tag._id),
        })
      }
      selectedIds={new Set(tags.map(({ _id }) => _id))}
      workspaceId={workspace.id}
    >
      <Button
        aria-label={
          tags.length > 0
            ? `Tags: ${tags.map(({ name }) => name).join(", ")}`
            : "Choose tags"
        }
        className={PILL}
        size="sm"
        variant="surface"
      >
        {first ? <TagMark tag={first} /> : <TagIcon aria-hidden="true" />}
        {tags.length === 0 ? "Tags" : null}
        {tags.length > 1 ? ` +${tags.length - 1}` : null}
      </Button>
    </TagMenu>
  );
}

/** What a teammate may decide right away. Nothing here is required. */
export function RequestChoices(props: ChoiceProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <AskerChoice {...props} />
      <StageChoice {...props} />
      {props.workspace.isAdmin ? <OwnerChoice {...props} /> : null}
      <TagsChoice {...props} />
    </div>
  );
}

/** Set once it is sent: changing it by then would not reach the request. */
export function TeamOnlyChoice({
  request,
}: {
  request: Pick<NewRequest, "change" | "draft" | "isSaving">;
}) {
  const id = useId();
  return (
    <span className="flex items-center gap-2.5 max-sm:order-last max-sm:pb-1 sm:me-auto">
      <Switch
        checked={request.draft.isTeamOnly}
        id={id}
        onCheckedChange={(isTeamOnly) => request.change({ isTeamOnly })}
        readOnly={request.isSaving}
      />
      <Label htmlFor={id}>
        <Text as="span" size="label" tone="muted">
          Only your team sees it
        </Text>
      </Label>
    </span>
  );
}

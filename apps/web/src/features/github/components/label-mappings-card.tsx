"use client";

import type { BadgeProps } from "@ctrl-ui/react/ui/badge";
import { Badge } from "@ctrl-ui/react/ui/badge";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@ctrl-ui/react/ui/empty";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Plus, Tag, Trash } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { TagBadge } from "@/components/tag-badge";
import { AddLabelMappingDialog } from "@/features/github/components/add-label-mapping-dialog";
import type {
  GitHubLabel,
  IssueStatus,
  NewLabelMapping,
  OrgStatus,
  RefletTag,
} from "@/features/github/components/label-mapping-types";
import { statusChoices } from "@/features/github/components/label-mapping-types";

interface LabelMapping {
  _id: Id<"githubLabelMappings">;
  autoSync: boolean;
  defaultStatus?: IssueStatus;
  githubLabelColor?: string;
  githubLabelName: string;
  syncClosedIssues?: boolean;
  tagColor?: string;
  tagName?: string;
  targetTagId?: Id<"tags">;
}

interface LabelMappingsCardProps {
  githubLabels: GitHubLabel[];
  isAdmin: boolean;
  isLoadingLabels: boolean;
  mappings: LabelMapping[];
  onAddMapping: (mapping: NewLabelMapping) => void;
  onDeleteMapping: (mappingId: Id<"githubLabelMappings">) => void;
  onFetchLabels: () => void;
  statuses: OrgStatus[];
  tags: RefletTag[];
}

const SIX_DIGIT_HEX = /^#?([\da-f]{6})$/i;
const LIGHT_FILL_LUMINANCE = 0.5;

function githubLabelInk(hex: string): string {
  const digits = SIX_DIGIT_HEX.exec(hex)?.[1];
  const luminance = digits
    ? (0.299 * Number.parseInt(digits.slice(0, 2), 16) +
        0.587 * Number.parseInt(digits.slice(2, 4), 16) +
        0.114 * Number.parseInt(digits.slice(4, 6), 16)) /
      255
    : 0;
  return luminance > LIGHT_FILL_LUMINANCE
    ? "var(--band)"
    : "var(--band-foreground)";
}

function githubLabelKnobs(color: string | undefined): BadgeProps["style"] {
  if (!color) {
    return;
  }
  const fill = `#${color}`;
  return {
    "--cui-badge-background": fill,
    "--cui-badge-foreground": githubLabelInk(fill),
  };
}

function MappingRow({
  mapping,
  isAdmin,
  onDelete,
  statusName,
}: {
  isAdmin: boolean;
  mapping: LabelMapping;
  onDelete: () => void;
  statusName: string | undefined;
}) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div className="flex min-w-0 items-center gap-3">
        <Badge
          className="max-w-48 min-w-0"
          size="sm"
          style={githubLabelKnobs(mapping.githubLabelColor)}
          title={mapping.githubLabelName}
        >
          <span className="truncate">{mapping.githubLabelName}</span>
        </Badge>
        {mapping.tagName ? (
          <>
            <span aria-hidden="true" className="text-muted-foreground">
              →
            </span>
            <span className="sr-only">maps to</span>
            <TagBadge
              className="max-w-48 min-w-0"
              color={mapping.tagColor}
              size="sm"
              title={mapping.tagName}
            >
              <span className="truncate">{mapping.tagName}</span>
            </TagBadge>
          </>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {statusName ? (
          <Badge size="sm" variant="outline">
            Imports as {statusName}
          </Badge>
        ) : null}
        {mapping.autoSync ? (
          <Badge size="sm" variant="outline">
            Auto-sync
          </Badge>
        ) : null}
        {isAdmin ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  aria-label={`Remove the ${mapping.githubLabelName} mapping`}
                  iconOnly
                  onClick={onDelete}
                  size="sm"
                  variant="ghost"
                >
                  <Trash aria-hidden="true" className="size-4" />
                </Button>
              }
            />
            <TooltipContent>Remove mapping</TooltipContent>
          </Tooltip>
        ) : null}
      </div>
    </li>
  );
}

export function LabelMappingsSection({
  mappings,
  githubLabels,
  statuses,
  tags,
  isAdmin,
  isLoadingLabels,
  onAddMapping,
  onDeleteMapping,
  onFetchLabels,
}: LabelMappingsCardProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const choices = statusChoices(statuses);

  const handleOpenDialog = () => {
    if (githubLabels.length === 0) {
      onFetchLabels();
    }
    setIsDialogOpen(true);
  };

  return (
    <>
      <div className="space-y-3">
        {isAdmin ? (
          <div className="flex justify-end">
            <Button onClick={handleOpenDialog} size="xs" variant="surface">
              <Plus
                aria-hidden="true"
                className="size-4"
                data-icon="inline-start"
              />
              Add mapping
            </Button>
          </div>
        ) : null}
        {mappings.length > 0 ? (
          <ul className="space-y-3">
            {mappings.map((mapping) => (
              <MappingRow
                isAdmin={isAdmin}
                key={mapping._id}
                mapping={mapping}
                onDelete={() => onDeleteMapping(mapping._id)}
                statusName={
                  choices.find(
                    (status) => status.semanticStatus === mapping.defaultStatus
                  )?.name
                }
              />
            ))}
          </ul>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyMedia>
                <Tag aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No label mappings yet</EmptyTitle>
              <EmptyDescription>
                Map a GitHub label to a Reflet tag to sync issues by label.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>

      <AddLabelMappingDialog
        githubLabels={githubLabels}
        isLoadingLabels={isLoadingLabels}
        onAddMapping={onAddMapping}
        onOpenChange={setIsDialogOpen}
        open={isDialogOpen}
        statuses={statuses}
        tags={tags}
      />
    </>
  );
}

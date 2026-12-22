"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { useState } from "react";
import type {
  GitHubLabel,
  NewLabelMapping,
  OrgStatus,
  RefletTag,
} from "@/features/github/components/label-mapping-types";
import { statusChoices } from "@/features/github/components/label-mapping-types";
import { SettingSwitchRow } from "@/features/github/components/setting-switch-row";
import { SwatchSelectField } from "@/features/github/components/swatch-select-field";
import { getTagColorValues } from "@/lib/tag-colors";

interface AddLabelMappingDialogProps {
  githubLabels: GitHubLabel[];
  isLoadingLabels: boolean;
  onAddMapping: (mapping: NewLabelMapping) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  statuses: OrgStatus[];
  tags: RefletTag[];
}

function labelPlaceholder(isLoadingLabels: boolean, hasNoLabels: boolean) {
  if (isLoadingLabels) {
    return "Loading labels…";
  }
  return hasNoLabels ? "No labels in this repository" : "Select a label";
}

export function AddLabelMappingDialog({
  githubLabels,
  isLoadingLabels,
  onAddMapping,
  onOpenChange,
  open,
  statuses,
  tags,
}: AddLabelMappingDialogProps) {
  const [selectedLabel, setSelectedLabel] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [autoSync, setAutoSync] = useState(true);
  const [syncClosedIssues, setSyncClosedIssues] = useState(false);
  const choices = statusChoices(statuses);

  const handleAddMapping = () => {
    if (!selectedLabel) {
      return;
    }
    onAddMapping({
      autoSync,
      defaultStatus: choices.find((s) => s.semanticStatus === selectedStatus)
        ?.semanticStatus,
      githubLabelColor: githubLabels.find((l) => l.name === selectedLabel)
        ?.color,
      githubLabelName: selectedLabel,
      syncClosedIssues,
      targetTagId: tags.find((t) => t._id === selectedTag)?._id,
    });
    setSelectedLabel("");
    setSelectedTag("");
    setSelectedStatus("");
    setAutoSync(true);
    setSyncClosedIssues(false);
    onOpenChange(false);
  };

  const hasNoLabels = !isLoadingLabels && githubLabels.length === 0;

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add label mapping</DialogTitle>
          <DialogDescription className="text-pretty">
            Issues with this GitHub label sync into Reflet with the tag and
            status you choose. Closed issues always import as Closed.
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <SwatchSelectField
            disabled={isLoadingLabels || hasNoLabels}
            id="github-label"
            label="GitHub label"
            onValueChange={setSelectedLabel}
            options={githubLabels.map((label) => ({
              fill: `#${label.color}`,
              key: label.id,
              label: label.name,
              value: label.name,
            }))}
            placeholder={labelPlaceholder(isLoadingLabels, hasNoLabels)}
            value={selectedLabel}
          />
          <SwatchSelectField
            emptyOptionLabel="No tag"
            id="reflet-tag"
            label="Tag (optional)"
            onValueChange={setSelectedTag}
            options={tags.map((tag) => ({
              fill: getTagColorValues(tag.color).text,
              key: tag._id,
              label: tag.name,
              value: tag._id,
            }))}
            placeholder="No tag"
            value={selectedTag}
          />
          <SwatchSelectField
            emptyOptionLabel="Keep default"
            id="imported-status"
            label="Status for imported issues"
            onValueChange={setSelectedStatus}
            options={choices.map((status) => ({
              fill: getTagColorValues(status.color).text,
              key: status._id,
              label: status.name,
              value: status.semanticStatus,
            }))}
            placeholder="Keep default"
            value={selectedStatus}
          />
          <SettingSwitchRow
            checked={autoSync}
            description="Import new issues with this label automatically"
            id="auto-sync-mapping"
            label="Auto-sync"
            onCheckedChange={setAutoSync}
          />
          <SettingSwitchRow
            checked={syncClosedIssues}
            description="Include closed issues when syncing"
            id="sync-closed"
            label="Sync closed issues"
            onCheckedChange={setSyncClosedIssues}
          />
        </DialogBody>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)} variant="surface">
            Cancel
          </Button>
          <Button
            disabled={!selectedLabel}
            onClick={handleAddMapping}
            tone="primary"
            variant="solid"
          >
            Add mapping
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

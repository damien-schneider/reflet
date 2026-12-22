"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Label } from "@ctrl-ui/react/ui/label";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId } from "react";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { SimilarRequests } from "@/features/roadmap/components/lane/similar-requests";
import { useNewRequest } from "@/features/roadmap/hooks/use-new-request";
import type { BoardStage } from "@/features/roadmap/lib/board";
import { submitWith } from "@/lib/submit-with";

interface LaneComposerProps {
  access: BoardAccess;
  onClose: () => void;
  stage: BoardStage;
}

/** One line at the top of a lane. It stays open to write the next one down. */
export function LaneComposer({ access, onClose, stage }: LaneComposerProps) {
  const switchId = useId();
  const { canSave, change, draft, error, isSaving, save, similar } =
    useNewRequest(access.organizationId);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      save(stage);
    }
  };

  return (
    <form
      aria-label={`New request in ${stage.name}`}
      className="bg-card shadow-raised animate-in fade-in zoom-in-98 mb-2.5 flex flex-col gap-3 rounded-xl p-3 duration-200 motion-reduce:animate-none"
      onSubmit={submitWith(() => save(stage))}
    >
      <Textarea
        aria-label="What do people need?"
        autoFocus
        className="min-h-9 resize-none"
        onChange={(event) => change({ title: event.target.value })}
        onKeyDown={handleKeyDown}
        placeholder="What do people need?"
        rows={1}
        value={draft.title}
      />
      <SimilarRequests
        onPick={(request) => {
          access.move(request, { stage });
          onClose();
        }}
        requests={similar}
        stage={stage}
      />
      {error ? (
        <Text as="p" role="alert" size="label" tone="danger">
          {error}
        </Text>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Switch
          checked={draft.isTeamOnly}
          id={switchId}
          onCheckedChange={(isTeamOnly) => change({ isTeamOnly })}
        />
        <Label className="shrink-0" htmlFor={switchId}>
          <Text as="span" size="label" tone="muted">
            Team only
          </Text>
        </Label>
        <div className="ml-auto flex items-center gap-1">
          <Button onClick={onClose} type="button" variant="ghost">
            Cancel
          </Button>
          <Button disabled={!canSave} type="submit" variant="solid">
            {isSaving ? "Adding…" : "Add"}
          </Button>
        </div>
      </div>
    </form>
  );
}

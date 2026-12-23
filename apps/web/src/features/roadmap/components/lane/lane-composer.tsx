"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Label } from "@ctrl-ui/react/ui/label";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId } from "react";
import { FormRefusal } from "@/components/ui/form/form-refusal";
import { MoveSimilar } from "@/features/feedback/new-request/similar/move-similar";
import { SimilarRequests } from "@/features/feedback/new-request/similar/similar-requests";
import { useSimilarRequests } from "@/features/feedback/new-request/similar/use-similar-requests";
import { useRequestDraft } from "@/features/feedback/new-request/use-request-draft";
import { titleTooLong } from "@/features/feedback/workspace/fields/request-title";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import type { BoardStage } from "@/features/roadmap/lib/board";
import { submitWith } from "@/lib/submit-with";
import { takeFocus } from "@/lib/take-focus";

interface LaneComposerProps {
  access: BoardAccess;
  onClose: () => void;
  stage: BoardStage;
}

/** Requests that ask for the same already can come here instead. */
function AskedBefore({
  access,
  onMoved,
  stage,
  title,
}: Pick<LaneComposerProps, "access" | "stage"> & {
  onMoved: () => void;
  title: string;
}) {
  const similar = useSimilarRequests(access.organizationId, title);
  return (
    <SimilarRequests
      action={(request) => (
        <MoveSimilar
          onMove={() => {
            access.move(request, { stage });
            onMoved();
          }}
          request={request}
          stage={stage}
        >
          Move here
        </MoveSimilar>
      )}
      hrefOf={access.requestHref}
      requests={similar}
    >
      Somebody may have asked for this already.
    </SimilarRequests>
  );
}

function ComposerEnd({
  isSaving,
  onCancel,
}: {
  isSaving: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="ml-auto flex items-center gap-1">
      <Button onClick={onCancel} type="button" variant="ghost">
        Cancel
      </Button>
      <Button
        disabled={isSaving}
        focusableWhenDisabled
        type="submit"
        variant="solid"
      >
        {isSaving ? "Adding…" : "Add"}
      </Button>
    </div>
  );
}

/** One line at the top of a lane. It stays open to write the next one down. */
export function LaneComposer({ access, onClose, stage }: LaneComposerProps) {
  const id = useId();
  const { change, discard, draft, isSaving, problem, send } = useRequestDraft({
    organizationId: access.organizationId,
    place: stage._id,
    startStage: stage,
  });
  const issue = problem ?? titleTooLong(draft.title);

  /** The next one is most likely for the same eyes. */
  const add = async () => {
    const { isTeamOnly } = draft;
    if (await send()) {
      change({ isTeamOnly });
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
    }
    /** Enter also ends a Japanese or Chinese word. */
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      add();
    }
  };

  return (
    <form
      aria-label={`New request in ${stage.name}`}
      className="bg-card shadow-raised animate-in fade-in zoom-in-98 mb-2.5 flex flex-col gap-3 rounded-xl p-3 duration-200 motion-reduce:animate-none"
      onSubmit={submitWith(add)}
    >
      <Textarea
        aria-describedby={issue ? `${id}-issue` : undefined}
        aria-invalid={issue !== null}
        aria-label="What do people need?"
        className="min-h-9 resize-none"
        onChange={(event) => change({ title: event.target.value })}
        onKeyDown={handleKeyDown}
        placeholder="What do people need?"
        ref={takeFocus}
        rows={1}
        value={draft.title}
      />
      <FormRefusal id={`${id}-issue`}>{issue}</FormRefusal>
      <AskedBefore
        access={access}
        onMoved={() => {
          discard();
          onClose();
        }}
        stage={stage}
        title={draft.title}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Switch
          checked={draft.isTeamOnly}
          id={id}
          onCheckedChange={(isTeamOnly) => change({ isTeamOnly })}
        />
        <Label className="shrink-0" htmlFor={id}>
          <Text as="span" size="label" tone="muted">
            Team only
          </Text>
        </Label>
        <ComposerEnd isSaving={isSaving} onCancel={onClose} />
      </div>
    </form>
  );
}

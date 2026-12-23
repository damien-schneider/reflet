"use client";

import type { FocusEvent } from "react";
import { useEffect, useRef } from "react";
import {
  endingNodeId,
  START_NODE_ID,
} from "@/features/surveys/lib/flow/map/connections";
import { nodeIdOf } from "@/features/surveys/lib/flow/map/elements";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import type { FlowStepRef } from "@/store/surveys";

const HEAD = "[data-step-head]";
const ROW = "[data-step-row]";
const STEPS = "[data-steps]";

/** Every step from the top of the list to its end. */
const stepIds = ({ endings, questions }: FlowModel): string[] => [
  START_NODE_ID,
  ...questions.map(({ _id }) => _id),
  ...endings.map(({ id }) => endingNodeId(id)),
];

const rowOf = (editor: HTMLElement, id: string | undefined) =>
  Array.from(editor.querySelectorAll<HTMLElement>(ROW)).find(
    ({ dataset }) => dataset.stepRow === id
  );

interface ShownSteps {
  isPreviewOpen: boolean;
  model: FlowModel;
  selection: FlowStepRef | null;
}

/**
 * What somebody pressed often goes away with its pane: a phone shows the steps
 * or one step, and a step closes when it is deleted. An opened step then takes
 * the focus, and a closed one gives it back to its row, or to the row that came
 * into its place. Whoever is still somewhere in the editor is left alone.
 */
export function useFocusFollowsStep({
  isPreviewOpen,
  model,
  selection,
}: ShownSteps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const openId = selection ? nodeIdOf(selection) : null;
  const pane = `${isPreviewOpen}:${openId}`;
  const ids = stepIds(model).join(" ");
  const before = useRef({ ids: ids.split(" "), pane });
  const lastId = useRef<string | null>(null);

  useEffect(() => {
    const editor = editorRef.current;
    const { ids: oldIds, pane: oldPane } = before.current;
    const newIds = ids.split(" ");
    before.current = { ids: newIds, pane };
    lastId.current = openId ?? lastId.current;
    const last = lastId.current;
    const isGone = last !== null && !newIds.includes(last);
    if (isGone) {
      lastId.current =
        newIds[Math.min(oldIds.indexOf(last), newIds.length - 1)] ?? null;
    }
    const isNew = pane !== oldPane || isGone;
    if (!(editor && isNew) || editor.contains(document.activeElement)) {
      return;
    }
    const place = openId
      ? editor.querySelector<HTMLElement>(HEAD)
      : (rowOf(editor, lastId.current ?? undefined) ??
        editor.querySelector<HTMLElement>(STEPS));
    place?.focus();
  }, [ids, openId, pane]);

  return {
    onFocus: ({ target }: FocusEvent<HTMLElement>) => {
      lastId.current =
        target.closest<HTMLElement>(ROW)?.dataset.stepRow ?? lastId.current;
    },
    ref: editorRef,
  };
}

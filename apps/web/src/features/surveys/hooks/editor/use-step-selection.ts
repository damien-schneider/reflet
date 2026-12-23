"use client";

import { useAtomValue, useSetAtom } from "jotai";
import { useEffect } from "react";
import { nodeIdOf } from "@/features/surveys/lib/flow/map/elements";
import type { FlowStepRef } from "@/store/surveys";
import { flowRevealRequestAtom, selectedFlowStepAtom } from "@/store/surveys";

export type SelectStep = (
  step: FlowStepRef | null,
  options?: { reveal?: boolean }
) => void;

/** Opens a step beside the canvas; `reveal` also moves the canvas to it. */
export function useSelectStep(): SelectStep {
  const setSelected = useSetAtom(selectedFlowStepAtom);
  const setRevealRequest = useSetAtom(flowRevealRequestAtom);
  return (step, { reveal = false } = {}) => {
    setSelected(step);
    if (step && reveal) {
      setRevealRequest(nodeIdOf(step));
    }
  };
}

/** The open step. Nothing stays open for the next survey. */
export function useSelectedStep(): FlowStepRef | null {
  const setSelected = useSetAtom(selectedFlowStepAtom);
  const setRevealRequest = useSetAtom(flowRevealRequestAtom);
  useEffect(
    () => () => {
      setSelected(null);
      setRevealRequest(null);
    },
    [setSelected, setRevealRequest]
  );
  return useAtomValue(selectedFlowStepAtom);
}

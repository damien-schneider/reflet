import { useNodesInitialized, useReactFlow } from "@xyflow/react";
import { useAtom } from "jotai";
import { useReducedMotion } from "motion/react";
import { useEffect } from "react";
import { flowRevealRequestAtom } from "@/store/surveys";

const REVEAL_DURATION_MS = 300;
const REVEAL_PADDING = "22%";

/** The pane beside the canvas opens first, so the canvas knows its new width. */
const afterPaneOpens = (callback: () => void) => {
  let secondFrame = 0;
  const firstFrame = requestAnimationFrame(() => {
    secondFrame = requestAnimationFrame(callback);
  });
  return () => {
    cancelAnimationFrame(firstFrame);
    cancelAnimationFrame(secondFrame);
  };
};

/** Brings a step picked elsewhere into view, once the canvas has drawn it. */
export function useCanvasReveal() {
  const [request, setRequest] = useAtom(flowRevealRequestAtom);
  const { fitView } = useReactFlow();
  const isDrawn = useNodesInitialized();
  const reducesMotion = useReducedMotion();

  useEffect(() => {
    if (!(request && isDrawn)) {
      return;
    }
    return afterPaneOpens(() => {
      fitView({
        duration: reducesMotion ? 0 : REVEAL_DURATION_MS,
        maxZoom: 1,
        nodes: [{ id: request }],
        padding: REVEAL_PADDING,
      });
      setRequest(null);
    });
  }, [fitView, isDrawn, reducesMotion, request, setRequest]);
}

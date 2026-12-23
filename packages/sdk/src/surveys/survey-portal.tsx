import type { SurveyPosition } from "@reflet/survey-core";
import { SURVEY_LAYER_CSS } from "@reflet/widget-core/survey/survey-css";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useShadowRoot } from "../shadow-root";
import { useSharedCorner } from "../shared-corner";
import { REFLET_Z_INDEX } from "../z-index";

export const SURVEY_HOST_ATTRIBUTE = "data-reflet-survey";

const LAYER_STYLES = `:host{all:initial}${SURVEY_LAYER_CSS}.rfs-layer{z-index:${REFLET_Z_INDEX.surveyLayer}}`;

/** Hosts an in-app survey in its own shadow root, so page CSS can't restyle it. */
export function SurveyPortal({
  children,
  position,
}: {
  children: ReactNode;
  position: SurveyPosition;
}) {
  const shadowRoot = useShadowRoot({
    attribute: SURVEY_HOST_ATTRIBUTE,
    styles: LAYER_STYLES,
  });
  useSharedCorner(shadowRoot, "survey");
  if (!shadowRoot) {
    return null;
  }
  return createPortal(
    <div className="rfs-layer" data-position={position}>
      {children}
    </div>,
    shadowRoot
  );
}

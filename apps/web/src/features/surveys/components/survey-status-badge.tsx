"use client";

import type { BadgeProps } from "@ctrl-ui/react/ui/badge";
import { useState } from "react";
import { TagBadge } from "@/components/tag-badge";
import { statusDisplay } from "@/features/surveys/lib/survey-status";
import type { SurveyStatus } from "@/store/surveys";

interface SurveyStatusBadgeProps {
  size?: BadgeProps["size"];
  survey: { endsAt?: number; startsAt?: number; status: SurveyStatus };
}

export function SurveyStatusBadge({ size, survey }: SurveyStatusBadgeProps) {
  const [shownAt] = useState(Date.now);
  const { color, detail, label } = statusDisplay(survey, shownAt);
  return (
    <TagBadge className="shrink-0" color={color} size={size} title={detail}>
      {label}
      {detail ? <span className="sr-only">, {detail}</span> : null}
    </TagBadge>
  );
}

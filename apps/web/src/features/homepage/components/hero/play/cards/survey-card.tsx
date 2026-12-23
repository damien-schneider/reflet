"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { ANSWER_INTERVAL_MS } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { PlayCard } from "@/features/homepage/components/hero/play/cards/play-card";
import { SurveyStars } from "@/features/homepage/components/hero/play/cards/survey-stars";
import { useArrivals } from "@/features/homepage/components/hero/play/cards/use-arrivals";
import { EXAMPLE } from "@/features/homepage/components/hero/play/play-moments";

interface SurveyCardProps {
  answers: number;
  average: number;
  onRate: (rating: number) => void;
  ownQuestion: string | null;
  rating: number | null;
}

export function SurveyCard({
  answers,
  average,
  onRate,
  ownQuestion,
  rating,
}: SurveyCardProps) {
  const shown = useArrivals(answers, ANSWER_INTERVAL_MS);
  return (
    <PlayCard className="flex flex-col gap-2">
      <Text size="caption" tone="muted">
        Survey · in the app, after the release
      </Text>
      <Text as="p" size="heading-4" weight="medium">
        {ownQuestion ? "Is it what you asked for?" : EXAMPLE.survey}
      </Text>
      {/* A thumb needs wide stars, so a phone has no room for words beside them. */}
      <div className="flex items-center gap-x-2.5 max-[26rem]:flex-col max-[26rem]:items-start">
        <SurveyStars average={average} onRate={onRate} rating={rating} />
        <div className="flex items-center gap-2.5">
          <Text numeric weight="medium">
            {average.toFixed(1)}
          </Text>
          <Text
            className="whitespace-nowrap"
            numeric
            size="caption"
            tone="muted"
          >
            {rating === null
              ? `from ${shown} answers`
              : `from ${shown}, with yours`}
          </Text>
        </div>
      </div>
    </PlayCard>
  );
}

"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { PencilSimple } from "@phosphor-icons/react";
import { useRef } from "react";
import { AskForm } from "@/features/homepage/components/hero/play/cards/ask-form";
import { PlayCard } from "@/features/homepage/components/hero/play/cards/play-card";
import { EXAMPLE } from "@/features/homepage/components/hero/play/play-moments";

interface AskCardProps {
  draft: string | null;
  onAsk: () => void;
  onWrite: (draft: string | null) => void;
  ownQuestion: string | null;
}

export function AskCard({ draft, onAsk, onWrite, ownQuestion }: AskCardProps) {
  const wasWriting = useRef(false);
  if (draft !== null) {
    return (
      <PlayCard>
        <AskForm
          draft={draft}
          onAsk={onAsk}
          onCancel={() => {
            wasWriting.current = true;
            onWrite(null);
          }}
          onWrite={onWrite}
        />
      </PlayCard>
    );
  }
  return (
    <PlayCard className="flex flex-col gap-1">
      <Text as="p" className="wrap-anywhere" size="heading-4" weight="medium">
        {ownQuestion ?? EXAMPLE.question}
      </Text>
      <div className="-mr-2 flex items-center gap-2">
        <span aria-hidden="true" className="bg-slow size-2 rounded-full" />
        <Text className="flex-1" size="caption" tone="muted">
          {ownQuestion ? "You · just now" : EXAMPLE.source}
        </Text>
        <Button
          onClick={() => onWrite("")}
          ref={(button) => {
            if (wasWriting.current) {
              wasWriting.current = false;
              button?.focus();
            }
          }}
          size="xs"
          variant="quiet"
        >
          <PencilSimple aria-hidden />
          Ask yours
        </Button>
      </div>
    </PlayCard>
  );
}

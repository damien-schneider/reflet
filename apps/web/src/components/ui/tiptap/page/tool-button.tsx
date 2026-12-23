"use client";

import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { ToolbarButton } from "@ctrl-ui/react/ui/toolbar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import type { Icon } from "@phosphor-icons/react";
import type { ReactElement } from "react";
import { useModifierKeyLabel } from "@/hooks/use-modifier-key-label";

interface ToolButtonProps {
  icon: Icon;
  isPressed?: boolean;
  label: string;
  /** Pressed with Cmd or Ctrl. */
  letter?: string;
  onPress?: () => void;
  /** What the button opens. The trigger goes inside, so the toolbar still dresses it. */
  trigger?: ReactElement;
}

/** One tool of the formatting bar, and its name on hover. */
export function ToolButton({
  icon: ToolIcon,
  isPressed,
  label,
  letter,
  onPress,
  trigger,
}: ToolButtonProps) {
  const modifier = useModifierKeyLabel();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <ToolbarButton
            aria-label={label}
            aria-pressed={isPressed}
            iconOnly
            onClick={onPress}
            render={trigger}
          >
            <ToolIcon aria-hidden="true" />
          </ToolbarButton>
        }
      />
      <TooltipContent>
        {label}
        {letter ? <Kbd variant="ghost">{`${modifier} ${letter}`}</Kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}

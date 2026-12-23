"use client";

import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { EyeIcon } from "@phosphor-icons/react";
import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import {
  AUDIENCE_CHOICES,
  AUDIENCE_LABELS,
  useChangeAudience,
} from "@/features/feedback/actions/use-change-audience";
import { WithRepliesGoingPublic } from "@/features/feedback/properties/with-replies-going-public";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

interface AudienceProps {
  request: RequestDetail;
  workspace: RequestWorkspace;
}

/** Who can see it: a choice of three, inside a menu. */
function AudienceChoices({ request, workspace }: AudienceProps) {
  const changeAudience = useChangeAudience();
  return (
    <DropdownMenuRadioGroup
      onValueChange={(value: unknown) => {
        const next = AUDIENCE_CHOICES.find((choice) => choice === value);
        if (next) {
          changeAudience([request], next);
        }
      }}
      value={publicationState(request)}
    >
      {AUDIENCE_CHOICES.map((choice) => (
        <DropdownMenuRadioItem closeOnClick key={choice} value={choice}>
          {choice === "approved" ? (
            <WithRepliesGoingPublic requests={[request]} workspace={workspace}>
              {AUDIENCE_LABELS[choice]}
            </WithRepliesGoingPublic>
          ) : (
            AUDIENCE_LABELS[choice]
          )}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}

export function AudienceSubMenu(props: AudienceProps) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <EyeIcon aria-hidden="true" />
        Who can see it
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <AudienceChoices {...props} />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

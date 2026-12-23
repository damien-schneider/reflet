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
import { WithRepliesGoingPublic } from "@/features/feedback/actions/replies-going-public";
import {
  AUDIENCE_CHOICES,
  AUDIENCE_LABELS,
  useChangeAudience,
} from "@/features/feedback/actions/use-change-audience";
import type { RequestDetail } from "@/features/feedback/workspace/types";

/** Who can see it: a choice of three, inside a menu. */
function AudienceChoices({ request }: { request: RequestDetail }) {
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
            <WithRepliesGoingPublic requests={[request]}>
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

export function AudienceSubMenu({ request }: { request: RequestDetail }) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <EyeIcon aria-hidden="true" />
        Who can see it
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <AudienceChoices request={request} />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

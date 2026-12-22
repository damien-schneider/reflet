"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import {
  EyeSlashIcon,
  GlobeSimpleIcon,
  SealCheckIcon,
  UserIcon,
} from "@phosphor-icons/react";
import type { PersonTrust } from "@/lib/person";
import { trustExplanation, trustLabel } from "@/lib/person";

const TRUST_ICONS: Record<PersonTrust, Icon> = {
  portal: GlobeSimpleIcon,
  unverified: UserIcon,
  verified: SealCheckIcon,
  visitor: EyeSlashIcon,
};

interface TrustChipProps {
  className?: string;
  label?: string;
  trust: PersonTrust;
}

/** Hover, tap or focus it to read why Reflet says so. */
export function TrustChip({
  className,
  trust,
  label = trustLabel(trust),
}: TrustChipProps) {
  const TrustIcon = TRUST_ICONS[trust];
  const tone = trust === "verified" ? "success" : "muted";
  return (
    <Popover>
      <PopoverTrigger
        closeDelay={100}
        delay={300}
        openOnHover
        render={
          <Button
            className={cn(
              "-mx-1 [--cui-button-gap:0.1875rem] [--cui-button-padding-inline:0.25rem]",
              className
            )}
            size="xs"
            tone={trust === "verified" ? "primary" : "neutral"}
            variant="quiet"
          />
        }
      >
        <TrustIcon
          aria-hidden="true"
          className={trust === "verified" ? "text-olive" : undefined}
        />
        <Text as="span" size="micro" tone={tone} weight="semibold">
          {label}
        </Text>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={label}
        className="w-64"
        padding="sm"
      >
        <Text size="caption" tone="muted">
          {trustExplanation(trust)}
        </Text>
      </PopoverContent>
    </Popover>
  );
}

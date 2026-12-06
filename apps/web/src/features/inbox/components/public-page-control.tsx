"use client";

import { Badge } from "@ctrl-ui/react/ui/badge";
import { Button } from "@ctrl-ui/react/ui/button";
import { Label } from "@ctrl-ui/react/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { ArrowSquareOut, Globe } from "@phosphor-icons/react";
import Link from "next/link";

interface PublicPageControlProps {
  onToggle: (enabled: boolean) => void;
  publicHref: string;
  /** `enabled` is undefined until the saved setting loads. */
  setting: { enabled: boolean | undefined; isSaving: boolean };
}

export function PublicPageControl({
  onToggle,
  publicHref,
  setting,
}: PublicPageControlProps) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button className="w-full justify-start" size="sm" variant="ghost" />
        }
      >
        <Globe aria-hidden />
        Public support page
        {setting.enabled !== undefined && (
          <Badge
            className="ms-auto"
            color={setting.enabled ? "green" : "neutral"}
            size="sm"
          >
            {setting.enabled ? "On" : "Off"}
          </Badge>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80" side="top">
        <PopoverHeader>
          <PopoverTitle>Public support page</PopoverTitle>
          <PopoverDescription>
            Visitors write to you from your public board. Their messages land in
            this inbox. While it’s off, new emails to your support address are
            turned away too.
          </PopoverDescription>
        </PopoverHeader>
        <div className="flex items-center justify-between gap-4 pt-1">
          <Label htmlFor="public-support-page-toggle">
            Accept messages from visitors
          </Label>
          <Switch
            checked={setting.enabled ?? false}
            disabled={setting.isSaving || setting.enabled === undefined}
            id="public-support-page-toggle"
            onCheckedChange={onToggle}
          />
        </div>
        {setting.enabled && (
          <Link
            className="inline-flex items-center gap-1 pt-2 text-label text-primary-text underline-offset-4 hover:underline"
            href={publicHref}
            rel="noopener"
            target="_blank"
          >
            Open the public page
            <ArrowSquareOut aria-hidden className="size-3.5" />
          </Link>
        )}
      </PopoverContent>
    </Popover>
  );
}

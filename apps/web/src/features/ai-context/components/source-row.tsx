"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRight, WarningCircle } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { RelativeAge } from "@/components/list/relative-age";
import { RowCell } from "@/components/list/rows/row-card";
import { showUndoToast } from "@/components/state/undo-toast";
import type { AiSource } from "@/features/ai-context/lib/source-facts";
import {
  isReading,
  PAGE_PROBLEM_TEXT,
  shortUrl,
} from "@/features/ai-context/lib/source-facts";
import { useProjectContext } from "@/features/project/components/project-context";
import { convexErrorMessage } from "@/lib/convex-error-message";

function SourceState({ source }: { source: AiSource }) {
  if (isReading(source)) {
    return (
      <span className="flex items-center gap-1.5">
        <Spinner aria-hidden="true" size="xs" />
        <Text size="caption" tone="muted">
          Reading the page…
        </Text>
      </span>
    );
  }
  if (source.status === "error") {
    return (
      <span className="flex items-start gap-1.5">
        <WarningCircle
          aria-hidden="true"
          className="text-destructive-text mt-0.5 size-3.5 shrink-0"
          weight="fill"
        />
        <Text className="text-pretty" size="caption" tone="danger">
          {PAGE_PROBLEM_TEXT[source.problem ?? "unreachable"]}
        </Text>
      </span>
    );
  }
  return (
    <Text className="line-clamp-2 text-pretty" size="caption" tone="muted">
      {source.description ?? "Read. The page has no description of its own."}
    </Text>
  );
}

function SourceActions({ name, source }: { name: string; source: AiSource }) {
  const { organizationId } = useProjectContext();
  const refresh = useMutation(api.integrations.website_references.refresh);
  const remove = useMutation(api.integrations.website_references.remove);
  const create = useMutation(api.integrations.website_references.create);

  const readAgain = async () => {
    try {
      await refresh({ id: source._id });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t read the page. Try again.")
      );
    }
  };

  const takeAway = async () => {
    try {
      await remove({ id: source._id });
      showUndoToast({
        message: `The AI no longer reads ${name}`,
        onUndo: () => create({ organizationId, url: source.url }),
      });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t remove the page. Try again.")
      );
    }
  };

  return (
    <RowCell className="max-sm:-ms-3" isControl>
      <Button
        aria-label={`Read ${name} again`}
        disabled={isReading(source)}
        focusableWhenDisabled
        onClick={readAgain}
        variant="ghost"
      >
        Read again
      </Button>
      <Button aria-label={`Remove ${name}`} onClick={takeAway} variant="ghost">
        Remove
      </Button>
    </RowCell>
  );
}

export function SourceRow({ source }: { source: AiSource }) {
  const { isAdmin } = useProjectContext();
  const name = source.title || shortUrl(source.url);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
        <span className="flex min-w-0 items-baseline gap-2">
          <a
            className="group flex min-w-0 items-center gap-1 underline-offset-4 hover:underline"
            href={source.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Text className="truncate" title={source.url} weight="medium">
              {name}
            </Text>
            <ArrowUpRight
              aria-hidden="true"
              className="text-muted-foreground size-3 shrink-0"
            />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          {source.lastFetchedAt ? (
            <span className="flex shrink-0 items-baseline gap-1">
              <Text size="caption" tone="muted">
                read
              </Text>
              <RelativeAge at={source.lastFetchedAt} size="caption" />
            </span>
          ) : null}
        </span>
        {source.title ? (
          <Text className="truncate" size="caption" tone="muted">
            {shortUrl(source.url)}
          </Text>
        ) : null}
        <SourceState source={source} />
      </div>
      {isAdmin ? <SourceActions name={name} source={source} /> : null}
    </li>
  );
}

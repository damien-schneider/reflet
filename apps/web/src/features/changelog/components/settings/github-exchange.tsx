"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { RowCard, RowTitle } from "@/components/list/rows/row-card";
import { useGithubExchange } from "@/features/changelog/hooks/settings/use-github-exchange";
import type { ExchangeRow } from "@/features/changelog/lib/settings/exchange-rows";
import {
  exchangeRows,
  sameOnBothSides,
} from "@/features/changelog/lib/settings/exchange-rows";
import { useProjectContext } from "@/features/project/components/project-context";

const FIRST_ROWS = 5;

function RowAction({
  isBusy,
  onPress,
  row,
}: {
  isBusy: boolean;
  onPress: () => void;
  row: ExchangeRow;
}) {
  if (row.isUnderway) {
    return (
      <Text className="shrink-0" role="status" size="label" tone="muted">
        On its way to GitHub…
      </Text>
    );
  }
  return (
    <Button
      aria-label={`${row.action}: ${row.title}`}
      disabled={isBusy}
      focusableWhenDisabled
      onClick={onPress}
      variant="surface"
    >
      {isBusy ? <Spinner aria-hidden="true" size="xs" /> : null}
      {row.action}
    </Button>
  );
}

/** Releases that are only here or only on GitHub, with the way across. */
export function GithubExchange({ repository }: { repository: string }) {
  const { isAdmin, organizationId } = useProjectContext();
  const { bringIn, busyId, exchange, push } = useGithubExchange(organizationId);
  const [isOpen, setIsOpen] = useState(false);
  if (!exchange) {
    return null;
  }
  const rows = exchangeRows(exchange);
  const visible = isOpen ? rows : rows.slice(0, FIRST_ROWS);

  return (
    <div className="flex flex-col gap-3">
      {rows.length > 0 ? (
        <RowCard label="Releases on one side only">
          {visible.map((row) => (
            <li
              className="flex items-center justify-between gap-4 py-2.5 ps-4 pe-3"
              key={row.id}
            >
              <RowTitle sub={row.where} title={row.title} />
              {isAdmin ? (
                <RowAction
                  isBusy={busyId === row.id}
                  onPress={() =>
                    row.kind === "github" ? bringIn(row.id) : push(row.id)
                  }
                  row={row}
                />
              ) : null}
            </li>
          ))}
        </RowCard>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {rows.length > FIRST_ROWS && !isOpen ? (
          <Button onClick={() => setIsOpen(true)} variant="ghost">
            Show all {rows.length}
          </Button>
        ) : null}
        <Text as="p" size="label" tone="muted">
          {sameOnBothSides(exchange.synced.length)}{" "}
          <TextLink
            href={`https://github.com/${repository}/releases`}
            rel="noopener noreferrer"
            target="_blank"
          >
            View releases on GitHub
          </TextLink>
        </Text>
      </div>
    </div>
  );
}

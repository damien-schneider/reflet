"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { format } from "date-fns";
import { useState } from "react";
import { RowCard, RowCell, RowTitle } from "@/components/list/rows/row-card";
import { Notice } from "@/components/state/notice";
import { convexErrorMessage } from "@/lib/convex-error-message";

const ACCESS_DATE_FORMAT = "MMM d, yyyy";
const REVOKE_FAILED = "Couldn’t revoke access. Try again.";

export interface RevocableAccess<TId extends string> {
  details: React.ReactNode;
  id: TId;
  label: string;
}

interface RevocableAccessListProps<TId extends string> {
  accesses: readonly RevocableAccess<TId>[] | undefined;
  empty: React.ReactNode;
  /** What the rows are, for a screen reader. */
  label: string;
  onRevoke: (id: TId) => Promise<unknown>;
}

export function AccessDate({ at }: { at: number }) {
  return (
    <time dateTime={new Date(at).toISOString()}>
      {format(at, ACCESS_DATE_FORMAT)}
    </time>
  );
}

function useRevokeAccess<TId extends string>(
  onRevoke: (id: TId) => Promise<unknown>
) {
  const [pendingId, setPendingId] = useState<TId | null>(null);
  const [error, setError] = useState<string | null>(null);

  const revokeAccess = async (id: TId) => {
    setPendingId(id);
    setError(null);
    try {
      await onRevoke(id);
    } catch (revokeError) {
      setError(convexErrorMessage(revokeError, REVOKE_FAILED));
    }
    setPendingId(null);
  };

  return { error, pendingId, revokeAccess };
}

/** What can act for you, each with one way to end it. */
export function RevocableAccessList<TId extends string>({
  accesses,
  empty,
  label,
  onRevoke,
}: RevocableAccessListProps<TId>) {
  const { error, pendingId, revokeAccess } = useRevokeAccess(onRevoke);

  if (accesses === undefined) {
    return <Skeleton className="h-18 w-full" shape="panel" />;
  }

  return (
    <>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {accesses.length === 0 ? (
        empty
      ) : (
        <RowCard label={label}>
          {accesses.map((access) => (
            <RevocableAccessRow
              access={access}
              key={access.id}
              onRevoke={revokeAccess}
              pendingId={pendingId}
            />
          ))}
        </RowCard>
      )}
    </>
  );
}

function RevocableAccessRow<TId extends string>({
  access,
  onRevoke,
  pendingId,
}: {
  access: RevocableAccess<TId>;
  onRevoke: (id: TId) => Promise<void>;
  pendingId: TId | null;
}) {
  const isPending = pendingId === access.id;
  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3">
      <RowCell>
        <RowTitle sub={access.details} title={access.label} />
      </RowCell>
      <Button
        aria-busy={isPending || undefined}
        aria-label={`Revoke ${access.label}`}
        disabled={pendingId !== null}
        onClick={() => onRevoke(access.id)}
        tone="danger"
        variant="ghost"
      >
        {isPending ? <Spinner data-icon="inline-start" size="xs" /> : null}
        Revoke
      </Button>
    </li>
  );
}

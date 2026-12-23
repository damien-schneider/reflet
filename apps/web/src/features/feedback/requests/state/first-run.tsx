"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { EmptyState } from "@/components/state/empty-state";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";

interface FirstRunProps {
  onNewRequest: () => void;
  workspace: RequestWorkspace;
}

/** Nobody asked for anything yet: three ways to change that. */
export function FirstRun({ onNewRequest, workspace }: FirstRunProps) {
  const { isPublic, slug } = workspace;
  return (
    <EmptyState
      action={
        <Button onClick={onNewRequest} variant="solid">
          Add one you heard this week
        </Button>
      }
      description="What people ask for lands here, whoever writes it down: a customer, a teammate or your widget."
      icon={<ProductIcon name="feedback" />}
      title="No requests yet"
    >
      <div className="flex flex-wrap justify-center gap-2">
        <ButtonLink
          render={<Link href={`/dashboard/${slug}/in-app`} />}
          variant="surface"
        >
          Put the widget in your app
        </ButtonLink>
        {isPublic ? (
          <ButtonLink render={<Link href={`/${slug}`} />} variant="surface">
            Open your portal
          </ButtonLink>
        ) : null}
      </div>
      {isPublic ? null : (
        <Text className="text-center text-pretty" size="label" tone="muted">
          Your portal is private, so customers can’t write there yet.
        </Text>
      )}
    </EmptyState>
  );
}

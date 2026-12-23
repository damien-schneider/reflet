"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useSortRequests } from "@/features/feedback/sorting/use-sort-requests";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { countOf } from "@/lib/count-words";

interface SortDialogProps {
  onOpenChange: (isOpen: boolean) => void;
  open: boolean;
  workspaceId: RequestWorkspace["id"];
}

const newText = (count: number | undefined): string => {
  if (count === undefined) {
    return "Counting your requests…";
  }
  if (count === 0) {
    return "Every request is sorted already.";
  }
  return `${countOf(count, "request has", "requests have")} never been sorted.`;
};

function SortChoices({ onOpenChange, workspaceId }: SortDialogProps) {
  const counts = useQuery(api.feedback.auto_tagging.getTriageCounts, {
    organizationId: workspaceId,
  });
  const sortRequests = useSortRequests(workspaceId);
  const start = (scope: "all" | "untriaged") => {
    onOpenChange(false);
    sortRequests(scope);
  };
  return (
    <>
      <DialogHeader>
        <DialogTitle>Sort requests with AI</DialogTitle>
        <DialogDescription>
          Reflet reads each request and adds tags from your own list. What a
          teammate chose stays as it is.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <Text as="p" size="label" tone="muted">
          {newText(counts?.untriaged)}
        </Text>
      </DialogBody>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button
          disabled={!counts?.all}
          focusableWhenDisabled
          onClick={() => start("all")}
          variant="surface"
        >
          Sort all {counts?.all ?? ""} again
        </Button>
        <Button
          disabled={!counts?.untriaged}
          focusableWhenDisabled
          onClick={() => start("untriaged")}
          variant="solid"
        >
          Sort {counts?.untriaged ?? ""} new
        </Button>
      </DialogFooter>
    </>
  );
}

export function SortDialog(props: SortDialogProps) {
  return (
    <Dialog onOpenChange={props.onOpenChange} open={props.open}>
      <DialogContent>
        {props.open ? <SortChoices {...props} /> : null}
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { useAtomValue, useSetAtom } from "jotai";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Notice } from "@/components/state/notice";
import {
  authDialogMessageAtom,
  authDialogOpenAtom,
  closeAuthDialogAtom,
} from "@/store/auth";
import { cancelWaitingActionAtom } from "@/store/portal";

/** Most readers of a portal never sign in, so the form comes when asked for. */
const UnifiedAuthForm = dynamic(
  () => import("@/features/auth/components/unified-auth/unified-auth-form"),
  {
    loading: () => (
      <div className="flex h-96 items-center justify-center" role="status">
        <Spinner />
        <span className="sr-only">Loading the sign-in form</span>
      </div>
    ),
  }
);

export function AuthDialog() {
  const isOpen = useAtomValue(authDialogOpenAtom);
  const closeDialog = useSetAtom(closeAuthDialogAtom);
  const cancelWaitingAction = useSetAtom(cancelWaitingActionAtom);
  const message = useAtomValue(authDialogMessageAtom);
  const pathname = usePathname();

  /** Otherwise the next sign-in on this browser would carry it out. */
  const giveUp = () => {
    closeDialog();
    cancelWaitingAction();
  };

  return (
    <Dialog onOpenChange={giveUp} open={isOpen}>
      <DialogContent className="max-w-110">
        <DialogHeader className="sr-only">
          <DialogTitle>Sign in to Reflet</DialogTitle>
          <DialogDescription>Sign in or create an account</DialogDescription>
        </DialogHeader>
        <div
          className={cn(
            "flex flex-col gap-5 p-6 sm:p-8",
            message && "max-sm:pt-13"
          )}
        >
          {message ? <Notice>{message}</Notice> : null}
          <UnifiedAuthForm
            headingLevel={2}
            isFramed={false}
            onLeave={closeDialog}
            redirectTo={pathname ?? undefined}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

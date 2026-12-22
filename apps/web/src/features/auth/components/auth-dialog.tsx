"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { usePathname } from "next/navigation";
import { Notice } from "@/components/state/notice";
import UnifiedAuthForm from "@/features/auth/components/unified-auth/unified-auth-form";
import {
  authDialogMessageAtom,
  authDialogOpenAtom,
  closeAuthDialogAtom,
} from "@/store/auth";

export function AuthDialog() {
  const [isOpen, setIsOpen] = useAtom(authDialogOpenAtom);
  const closeDialog = useSetAtom(closeAuthDialogAtom);
  const message = useAtomValue(authDialogMessageAtom);
  const pathname = usePathname();

  return (
    <Dialog onOpenChange={setIsOpen} open={isOpen}>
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
            onSuccess={closeDialog}
            redirectTo={pathname ?? undefined}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

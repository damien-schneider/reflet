"use client";

import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@ctrl-ui/react/ui/sheet";
import { useAtom } from "jotai";
import { useRefletDesk } from "@/features/dashboard/hooks/use-reflet-desk";
import { SupportDesk } from "@/features/support/components/desk/support-desk";
import { useDeparture } from "@/hooks/use-departure";
import { authClient } from "@/lib/auth-client";
import { refletSupportOpenAtom } from "@/store/dashboard-atoms";

/** Write to the people who make Reflet, from any page of the dashboard. */
export function RefletSupport() {
  const [isOpen, setIsOpen] = useAtom(refletSupportOpenAtom);
  useDeparture(isOpen, () => setIsOpen(false));
  const { data: session } = authClient.useSession();
  const { desk } = useRefletDesk();
  if (!desk) {
    return null;
  }

  return (
    <Sheet onOpenChange={setIsOpen} open={isOpen}>
      <SheetContent className="w-full max-w-md" showCloseButton>
        <SheetHeader>
          <SheetTitle>{desk.name} support</SheetTitle>
          <SheetDescription>
            Questions, bugs, billing. The team replies right here.
          </SheetDescription>
        </SheetHeader>
        <SheetBody padding="none">
          <SupportDesk account={session?.user.email} team={desk} />
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

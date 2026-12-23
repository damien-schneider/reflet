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
import { useState } from "react";
import { PanelBoundary } from "@/components/state/panel-boundary";
import { SupportDesk } from "@/features/support/components/desk/support-desk";
import { useDeparture } from "@/hooks/use-departure";
import { authClient } from "@/lib/auth-client";
import { refletSupportDeskAtom } from "@/store/dashboard-atoms";

/** Write to the people who make Reflet, from any page of the dashboard. */
export function RefletSupport() {
  const [desk, setDesk] = useAtom(refletSupportDeskAtom);
  /** Stays while the sheet slides away. */
  const [team, setTeam] = useState(desk);
  if (desk && desk !== team) {
    setTeam(desk);
  }
  const isOpen = desk !== null;
  const close = () => setDesk(null);
  useDeparture(isOpen, close);
  const { data: session } = authClient.useSession();

  return (
    <Sheet onOpenChange={(next) => (next ? undefined : close())} open={isOpen}>
      <SheetContent className="w-full max-w-md" showCloseButton>
        <SheetHeader>
          <SheetTitle>{team?.name} support</SheetTitle>
          <SheetDescription>
            Questions, bugs, billing. The team replies right here.
          </SheetDescription>
        </SheetHeader>
        <SheetBody padding="none">
          {team ? (
            <PanelBoundary subject="Your conversations">
              <SupportDesk account={session?.user.email} team={team} />
            </PanelBoundary>
          ) : null}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

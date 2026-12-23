"use client";

import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@ctrl-ui/react/ui/sheet";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { PersonCard } from "@/components/person/person-card";
import { PersonFacts } from "@/components/person/person-facts";
import { PanelBoundary } from "@/components/state/panel-boundary";
import { PersonHistory } from "@/features/inbox/components/person/person-history";
import { ProfileReach } from "@/features/inbox/components/person/person-profile-pane";
import { inboxQuery } from "@/features/inbox/lib/inbox-location";
import {
  profileContact,
  profileFacts,
  profileTrust,
  seenFacts,
} from "@/features/inbox/lib/person/person-profile";
import type { KnownPerson } from "@/features/people/open-person";
import { OpenPersonContext } from "@/features/people/open-person";
import { PersonCardSkeleton } from "@/features/people/person-profile-card";
import { profilePerson } from "@/features/people/profile-person";

interface PersonWorkspace {
  organizationId: Id<"organizations">;
  orgSlug: string;
}

function PersonProfileContent({
  known,
  onLeave,
  organizationId,
  orgSlug,
}: PersonWorkspace & { known: KnownPerson; onLeave: () => void }) {
  const profile = useQuery(api.people.profile.get, {
    organizationId,
    person: known.ref,
  });
  if (profile === undefined) {
    return <PersonCardSkeleton />;
  }
  if (profile === null) {
    return (
      <PersonCard className="p-0" person={known.person} trust={known.trust} />
    );
  }
  const seen = profile.kind === "visitor" ? [] : seenFacts(profile.seen);
  return (
    <>
      <PersonCard
        className="p-0"
        facts={profileFacts(profile)}
        person={profilePerson(profile, known.person)}
        subtitle={profileContact(profile)}
        trust={profileTrust(profile)}
      />
      {seen.length > 0 ? <PersonFacts facts={seen} trust="visitor" /> : null}
      {profile.isTeammate ? null : <ProfileReach reach={profile.reach} />}
      <PersonHistory
        hrefForConversation={(conversation) =>
          `/dashboard/${orgSlug}/inbox${inboxQuery({ conversationId: conversation })}`
        }
        onOpen={onLeave}
        orgSlug={orgSlug}
        profile={profile}
      />
    </>
  );
}

/**
 * Everything Reflet holds about one person, over the request they wrote in. Who
 * is open belongs to what is in here, so it never shows over another request.
 */
export function PersonSheetBoundary({
  children,
  ...workspace
}: PersonWorkspace & { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  /** Stays on screen while the sheet slides away. */
  const [known, setKnown] = useState<KnownPerson | null>(null);
  const openPerson = (person: KnownPerson) => {
    setKnown(person);
    setIsOpen(true);
  };
  return (
    <OpenPersonContext value={openPerson}>
      {children}
      <Sheet onOpenChange={setIsOpen} open={isOpen}>
        <SheetContent className="w-full max-w-md" showCloseButton>
          <SheetHeader>
            <SheetTitle>Profile</SheetTitle>
          </SheetHeader>
          <SheetBody className="gap-8">
            {known ? (
              <PanelBoundary subject="This profile">
                <PersonProfileContent
                  {...workspace}
                  known={known}
                  onLeave={() => setIsOpen(false)}
                />
              </PanelBoundary>
            ) : null}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </OpenPersonContext>
  );
}

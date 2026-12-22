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
import { useAtom } from "jotai";
import { useState } from "react";
import { PersonCard } from "@/components/person/person-card";
import { PersonFacts } from "@/components/person/person-facts";
import { PersonHistory } from "@/features/inbox/components/person/person-history";
import { ProfileReach } from "@/features/inbox/components/person/person-profile-pane";
import { inboxQuery } from "@/features/inbox/lib/inbox-location";
import {
  profileContact,
  profileFacts,
  profileTrust,
  seenFacts,
} from "@/features/inbox/lib/person/person-profile";
import { PersonCardSkeleton } from "@/features/people/person-profile-card";
import { profilePerson } from "@/features/people/profile-person";
import type { KnownPerson } from "@/store/people";
import { openPersonAtom } from "@/store/people";

interface PersonSheetProps {
  organizationId: Id<"organizations">;
  orgSlug: string;
}

function PersonProfileContent({
  known,
  organizationId,
  orgSlug,
}: PersonSheetProps & { known: KnownPerson }) {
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
        orgSlug={orgSlug}
        profile={profile}
      />
    </>
  );
}

/** Everything Reflet holds about one person, over the request they wrote in. */
export function PersonSheet({ organizationId, orgSlug }: PersonSheetProps) {
  const [known, setKnown] = useAtom(openPersonAtom);
  /** Stays on screen while the sheet slides away. */
  const [shown, setShown] = useState(known);
  if (known && known !== shown) {
    setShown(known);
  }
  return (
    <Sheet
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setKnown(null);
        }
      }}
      open={known !== null}
    >
      <SheetContent className="w-full max-w-md" showCloseButton>
        <SheetHeader>
          <SheetTitle>Profile</SheetTitle>
        </SheetHeader>
        <SheetBody className="gap-8">
          {shown ? (
            <PersonProfileContent
              known={shown}
              organizationId={organizationId}
              orgSlug={orgSlug}
            />
          ) : null}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

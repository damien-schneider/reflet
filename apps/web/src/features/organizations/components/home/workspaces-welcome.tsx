import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { RefletMark } from "@/components/brand/reflet-mark";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import { CreateWorkspaceForm } from "@/features/organizations/components/create/create-workspace-form";
import type { MyInvitation } from "@/features/organizations/components/invitation/invitation-rows";
import { InvitationRows } from "@/features/organizations/components/invitation/invitation-rows";

const done = () => undefined;

const NEW_HERE =
  "Hear what customers ask for, decide what to build, and tell them when it ships. It starts with a workspace for your product.";
const INVITED = "Join the workspace you were invited to, or create your own.";

interface WorkspacesWelcomeProps {
  invitations: readonly MyInvitation[];
  /** What to read instead, for somebody who came for something precise. */
  lede?: string;
  /** The page of the new workspace that opens, its setup if left out. */
  nextPage?: string;
}

/** The first screen of somebody who is in no workspace yet. */
export function WorkspacesWelcome({
  invitations,
  lede,
  nextPage,
}: WorkspacesWelcomeProps) {
  const isInvited = invitations.length > 0;

  return (
    <ScrollPane contentClassName="items-center justify-center px-5 py-16">
      <div className="flex w-full max-w-md flex-col gap-10">
        <header className="flex flex-col gap-3">
          <RefletMark className="mb-3 size-9" />
          <Heading className="text-balance" level={1} size="display">
            Welcome to Reflet
          </Heading>
          <Text as="p" className="text-pretty" tone="muted">
            {lede ?? (isInvited ? INVITED : NEW_HERE)}
          </Text>
        </header>
        {isInvited ? <InvitationRows invitations={invitations} /> : null}
        <CreateWorkspaceForm
          nextPage={nextPage}
          onCreated={done}
          takesFocus={!isInvited}
        />
      </div>
    </ScrollPane>
  );
}

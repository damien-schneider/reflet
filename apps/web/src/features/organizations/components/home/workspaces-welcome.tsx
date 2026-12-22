import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { RefletMark } from "@/components/brand/reflet-mark";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import { CreateWorkspaceForm } from "@/features/organizations/components/create/create-workspace-form";
import type { MyInvitation } from "@/features/organizations/components/invitation/invitation-rows";
import { InvitationRows } from "@/features/organizations/components/invitation/invitation-rows";

const done = () => undefined;

/** The first screen of somebody who is in no workspace yet. */
export function WorkspacesWelcome({
  invitations,
}: {
  invitations: readonly MyInvitation[];
}) {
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
            {isInvited
              ? "Join the workspace you were invited to, or create your own."
              : "Hear what customers ask for, decide what to build, and tell them when it ships. It starts with a workspace for your product."}
          </Text>
        </header>
        {isInvited ? <InvitationRows invitations={invitations} /> : null}
        <CreateWorkspaceForm autoFocus={!isInvited} onCreated={done} />
      </div>
    </ScrollPane>
  );
}

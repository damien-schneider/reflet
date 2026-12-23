"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check } from "@phosphor-icons/react";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useState } from "react";
import { ChannelOrbit } from "@/features/onboarding/components/welcome/channel-orbit";
import {
  LinkChannel,
  SwitchChannel,
} from "@/features/onboarding/components/welcome/channel-row";
import { useFinishWelcome } from "@/features/onboarding/hooks/use-finish-welcome";
import type { SwitchId } from "@/features/onboarding/lib/channels";
import {
  CHANNEL_LINKS,
  channelSwitches,
} from "@/features/onboarding/lib/channels";
import { portalAddress } from "@/features/project/lib/root-domain";

const PICKED_AT_FIRST: readonly SwitchId[] = ["portal", "support"];

interface WelcomeDialogProps {
  isOpen: boolean;
  org: MemberOrganization;
}

function WelcomeFoot({
  count,
  isFinishing,
  onSkip,
  onTurnOn,
}: {
  count: number;
  isFinishing: boolean;
  onSkip: () => void;
  onTurnOn: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 px-6 pt-3 pb-6 md:px-9 md:pb-7">
      <Text as="p" className="me-auto max-sm:w-full" size="label" tone="muted">
        You can change this in Settings.
      </Text>
      <Button
        disabled={isFinishing}
        focusableWhenDisabled
        onClick={onSkip}
        variant="ghost"
      >
        Skip for now
      </Button>
      <Button
        disabled={isFinishing || count === 0}
        focusableWhenDisabled
        onClick={onTurnOn}
        variant="solid"
      >
        {isFinishing ? (
          <Spinner data-icon="inline-start" size="xs" />
        ) : (
          <Check aria-hidden="true" data-icon="inline-start" />
        )}
        {count > 0 ? `Turn on ${count}` : "Turn on"}
      </Button>
    </div>
  );
}

/** The question scrolls on a small screen, the answer below it stays put. */
function WelcomeScroll({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5.5 overflow-y-auto overscroll-contain px-6 pt-6 pb-3 md:px-9 md:pt-9">
      {children}
    </div>
  );
}

/** The one question of the first visit. Every switch does what it says at once. */
export function WelcomeDialog({ isOpen, org }: WelcomeDialogProps) {
  const [picked, setPicked] = useState<ReadonlySet<SwitchId>>(
    () => new Set(PICKED_AT_FIRST)
  );
  const { isFinishing, skip, turnOn } = useFinishWelcome(org._id);
  const address = portalAddress(org.slug);

  const pick = (id: SwitchId, isOn: boolean) => {
    const next = new Set(picked);
    if (isOn) {
      next.add(id);
    } else {
      next.delete(id);
    }
    setPicked(next);
  };

  return (
    <Dialog
      disablePointerDismissal
      onOpenChange={(open) => (open ? undefined : skip())}
      open={isOpen}
    >
      <DialogContent
        className="top-1/2 max-h-[calc(100dvh-2rem)] -translate-y-1/2 overflow-hidden md:h-145 md:flex-row"
        showCloseButton={false}
        style={{ "--cui-popup-dialog-max-inline-size": "57.5rem" }}
      >
        <ChannelOrbit address={address} lit={picked} org={org} />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <WelcomeScroll>
            <div className="flex flex-col gap-1.5">
              <DialogTitle>
                <Text
                  as="span"
                  className="text-pretty wrap-anywhere"
                  size="heading-2"
                >
                  Where can customers reach {org.name}?
                </Text>
              </DialogTitle>
              <DialogDescription>
                Turn on what fits. Ideas land in Feedback, messages in your
                inbox.
              </DialogDescription>
            </div>
            <ul className="flex flex-col gap-4">
              {channelSwitches(address).map((channel) => (
                <SwitchChannel
                  channel={channel}
                  isOn={picked.has(channel.id)}
                  key={channel.id}
                  onChange={(isOn) => pick(channel.id, isOn)}
                />
              ))}
              {CHANNEL_LINKS.map((channel) => (
                <LinkChannel
                  channel={channel}
                  href={`/dashboard/${org.slug}/${channel.path}`}
                  key={channel.path}
                />
              ))}
            </ul>
          </WelcomeScroll>
          <WelcomeFoot
            count={picked.size}
            isFinishing={isFinishing}
            onSkip={skip}
            onTurnOn={() => turnOn(picked)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

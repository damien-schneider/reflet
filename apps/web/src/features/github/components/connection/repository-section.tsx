"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { GithubLogo } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useAction, useMutation } from "convex/react";
import Image from "next/image";
import { useState } from "react";
import { RowCard, RowCell, RowTitle } from "@/components/list/rows/row-card";
import { Notice } from "@/components/state/notice";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { RepositoryPicker } from "@/features/github/components/connection/repository-picker";
import type { GitHubStatus } from "@/features/github/lib/github-connection";
import { runOrToast } from "@/features/github/lib/github-settings-errors";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsSection } from "@/features/project/components/settings-page";

const AVATAR_SIZE = 32;

function AccountAvatar({ src }: { src: string | undefined }) {
  return src ? (
    <Image
      alt=""
      className="size-8 shrink-0 rounded-full"
      height={AVATAR_SIZE}
      src={src}
      width={AVATAR_SIZE}
    />
  ) : (
    <GithubLogo
      aria-hidden="true"
      className="text-muted-foreground size-8 shrink-0"
    />
  );
}

function DisconnectButton() {
  const { organizationId } = useProjectContext();
  const disconnect = useAction(
    api.integrations.github.client_actions.disconnect
  );
  const [isAsking, setIsAsking] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  const handleConfirm = async () => {
    setIsLeaving(true);
    await runOrToast(async () => {
      const { webhookCleanupError } = await disconnect({ organizationId });
      if (webhookCleanupError) {
        toast.warning(
          "GitHub is disconnected, but its webhook is still there",
          {
            description: webhookCleanupError,
          }
        );
      } else {
        toast.success("GitHub is disconnected");
      }
    }, "Couldn’t disconnect GitHub.");
    setIsLeaving(false);
  };

  return (
    <>
      <Button
        disabled={isLeaving}
        focusableWhenDisabled
        onClick={() => setIsAsking(true)}
        variant="ghost"
      >
        {isLeaving ? "Disconnecting…" : "Disconnect"}
      </Button>
      <DestructiveConfirmDialog
        confirmLabel="Disconnect GitHub"
        description="Releases and issues stop syncing, merges no longer ship requests, and your label rules are deleted. Requests and release notes that already came in stay."
        onConfirm={handleConfirm}
        onOpenChange={setIsAsking}
        open={isAsking}
        title="Disconnect GitHub?"
      />
    </>
  );
}

function ConnectedRow({
  onChange,
  status,
}: {
  onChange: () => void;
  status: GitHubStatus;
}) {
  const { isAdmin } = useProjectContext();
  const account = status.accountLogin ?? "your GitHub account";
  return (
    <RowCard label="Repository">
      <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <AccountAvatar src={status.accountAvatarUrl} />
        <div className="min-w-0 flex-1 basis-40">
          <RowTitle
            sub={
              status.repositoryFullName
                ? `Connected through ${account}`
                : "Connected. Pick a repository to start."
            }
            title={status.repositoryFullName ?? account}
          />
        </div>
        {isAdmin ? (
          <RowCell className="max-sm:-ms-3" isControl>
            {status.hasRepository ? (
              <Button onClick={onChange} variant="ghost">
                Change repository
              </Button>
            ) : null}
            <DisconnectButton />
          </RowCell>
        ) : null}
      </li>
    </RowCard>
  );
}

/** After a switch, when GitHub refused to delete the webhook of the old one. */
function LeftoverWebhook({ reason }: { reason: string }) {
  const { isAdmin, organizationId } = useProjectContext();
  const dismiss = useMutation(
    api.integrations.github.mutations.dismissWebhookCleanupError
  );
  return (
    <Notice
      action={
        isAdmin ? (
          <Button
            onClick={() =>
              runOrToast(
                () => dismiss({ organizationId }),
                "Couldn’t hide this message."
              )
            }
            variant="surface"
          >
            Dismiss
          </Button>
        ) : undefined
      }
      tone="limit"
    >
      Your previous repository still has a Reflet webhook. {reason}
    </Notice>
  );
}

export function RepositorySection({ status }: { status: GitHubStatus }) {
  const { isAdmin } = useProjectContext();
  const [isChanging, setIsChanging] = useState(false);
  const close = () => setIsChanging(false);
  const isChoosing = isAdmin && (isChanging || !status.hasRepository);

  return (
    <SettingsSection title="Repository">
      <ConnectedRow onChange={() => setIsChanging(true)} status={status} />
      {isChoosing ? (
        <RepositoryPicker
          {...(status.hasRepository
            ? {
                hint: `Switching turns off automatic releases until you turn them on again, and forgets the issues read from ${status.repositoryFullName}. Requests and release notes stay.`,
                onCancel: close,
                submitLabel: "Switch repository",
              }
            : { submitLabel: "Connect repository" })}
          onDone={close}
        />
      ) : null}
      {status.webhookCleanupError ? (
        <LeftoverWebhook reason={status.webhookCleanupError} />
      ) : null}
    </SettingsSection>
  );
}

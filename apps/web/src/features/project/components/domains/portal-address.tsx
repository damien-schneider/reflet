import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRight, CheckCircle, Hourglass } from "@phosphor-icons/react";
import { CopyButton } from "@/components/copy-button";

interface PortalAddressProps {
  address: string;
  /** Visitors can open it right now. */
  isLive: boolean;
  /** Why it does not open yet. */
  note?: string;
}

/** An address of the portal, to copy or to open. */
export function PortalAddress({ address, isLive, note }: PortalAddressProps) {
  return (
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <div className="flex min-w-0 flex-1 basis-64 items-center gap-1">
        <Text className="truncate" mono title={address}>
          {address}
        </Text>
        <CopyButton label={`Copy ${address}`} value={`https://${address}`} />
      </div>
      {isLive ? (
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <CheckCircle
              aria-hidden="true"
              className="text-success-text size-4"
            />
            <Text size="label">Live</Text>
          </span>
          <ButtonLink
            aria-label={`Open ${address} in a new tab`}
            href={`https://${address}`}
            rel="noreferrer"
            target="_blank"
            variant="surface"
          >
            Open
            <ArrowUpRight aria-hidden="true" />
          </ButtonLink>
        </div>
      ) : null}
      {note && !isLive ? (
        <span className="flex items-center gap-1.5" role="status">
          <Hourglass aria-hidden="true" className="text-warning-text size-4" />
          <Text size="label">{note}</Text>
        </span>
      ) : null}
    </div>
  );
}

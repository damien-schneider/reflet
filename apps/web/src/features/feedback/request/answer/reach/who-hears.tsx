"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react";
import { ProductIcon } from "@/components/brand/product-icon";
import { PaneBlock } from "@/features/feedback/request/answer/pane-block";
import type { HearsLine } from "@/features/feedback/request/answer/reach/hears-lines";
import { hearsLines } from "@/features/feedback/request/answer/reach/hears-lines";
import { useReach } from "@/features/feedback/request/answer/reach/use-reach";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type { RequestDetail } from "@/features/feedback/workspace/types";

function ChannelIcon({
  channel,
  className,
}: Pick<HearsLine, "channel"> & { className: string }) {
  if (channel === "email") {
    return <EnvelopeSimpleIcon aria-hidden="true" className={className} />;
  }
  return (
    <ProductIcon
      className={className}
      name={channel === "changelog" ? "changelog" : "notifications"}
    />
  );
}

function HearsItem({ channel, isSilent, text }: HearsLine) {
  return (
    <li className="flex gap-2">
      <ChannelIcon
        channel={channel}
        className={cn(
          "text-muted-foreground mt-0.75 size-3.75 shrink-0",
          isSilent && "opacity-50"
        )}
      />
      <Text as="span" size="label" tone={isSilent ? "muted" : undefined}>
        {text}
      </Text>
    </li>
  );
}

/** Before the team acts, it knows who will hear about it. */
export function WhoHears({ request }: { request: RequestDetail }) {
  const reach = useReach(request._id);
  if (reach === null) {
    return null;
  }
  return (
    <PaneBlock label="Who hears about it">
      {reach ? (
        <ul className="flex flex-col gap-2.5">
          {hearsLines({
            name: firstNameOf(request.author),
            reach,
            release: request.release,
          }).map((line) => (
            <HearsItem key={line.channel} {...line} />
          ))}
        </ul>
      ) : (
        <Skeleton aria-hidden="true" className="h-12 w-full" />
      )}
    </PaneBlock>
  );
}

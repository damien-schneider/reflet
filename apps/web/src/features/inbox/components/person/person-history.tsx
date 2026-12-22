import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import type { ReactNode } from "react";
import { GroupHead } from "@/components/list/group-head";
import { RelativeAge } from "@/components/list/relative-age";
import { StageIcon } from "@/components/request/stage/stage-icon";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import type { PersonProfile } from "@/features/inbox/lib/person/person-profile";

interface HistoryRowProps {
  at: number;
  href: string;
  icon?: ReactNode;
  title: string;
}

function HistoryRow({ at, href, icon, title }: HistoryRowProps) {
  return (
    <li>
      <Link
        className="hover:bg-hover -mx-2 flex min-h-8 items-center gap-2 rounded-md px-2 py-1 transition-colors duration-(--duration-fast)"
        href={href}
      >
        {icon}
        <Text as="span" className="min-w-0 flex-1 truncate" size="label">
          {title}
        </Text>
        <RelativeAge at={at} className="shrink-0" size="caption" />
      </Link>
    </li>
  );
}

function HistorySection({
  children,
  count,
  label,
}: {
  children: ReactNode;
  count: number;
  label: string;
}) {
  if (count === 0) {
    return null;
  }
  return (
    <section className="flex flex-col gap-1">
      <GroupHead count={count} label={label} />
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

interface PersonHistoryProps {
  hrefForConversation: (id: ConversationId) => string;
  /** Left out: people are reading it right now. */
  openConversationId?: ConversationId;
  orgSlug: string;
  profile: PersonProfile;
}

/** What they asked for, voted on and wrote before. The five newest of each. */
export function PersonHistory({
  hrefForConversation,
  openConversationId,
  orgSlug,
  profile: { conversations, requests, votes },
}: PersonHistoryProps) {
  const requestHref = (id: string) => `/dashboard/${orgSlug}/feedback/${id}`;
  const others =
    conversations?.latest.filter(({ id }) => id !== openConversationId) ?? [];
  return (
    <>
      <HistorySection count={requests.count} label="Asked for">
        {requests.latest.map(({ createdAt, id, stage, status, title }) => (
          <HistoryRow
            at={createdAt}
            href={requestHref(id)}
            icon={
              <StageIcon
                label={stage?.name}
                showLabel={false}
                status={status}
              />
            }
            key={id}
            title={title}
          />
        ))}
      </HistorySection>
      <HistorySection count={votes.count} label="Voted on">
        {votes.latest.map(({ id, stage, status, title, votedAt }) => (
          <HistoryRow
            at={votedAt}
            href={requestHref(id)}
            icon={
              <StageIcon
                label={stage?.name}
                showLabel={false}
                status={status}
              />
            }
            key={id}
            title={title}
          />
        ))}
      </HistorySection>
      <HistorySection count={others.length} label="Other conversations">
        {others.map(({ id, lastMessageAt, preview, subject }) => (
          <HistoryRow
            at={lastMessageAt}
            href={hrefForConversation(id)}
            key={id}
            title={subject || preview || "Conversation"}
          />
        ))}
      </HistorySection>
    </>
  );
}

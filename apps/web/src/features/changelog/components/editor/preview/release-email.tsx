import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { releaseExcerpt } from "@reflet/backend/convex/changelog/release_text";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import type { WrittenForRequest } from "@/features/changelog/lib/editor/announcement";
import type { ReleaseText } from "@/features/changelog/lib/editor/release-text";
import { wordFor } from "@/lib/count-words";

/** What `release_letters.ts` puts in: a start of the text, ten requests. */
const EXCERPT_LENGTH = 300;
const MAX_LISTED_REQUESTS = 10;

interface ReleaseEmailProps {
  org: MemberOrganization;
  /** Set for the people who asked. A subscriber gets the plain release. */
  requests?: readonly WrittenForRequest[];
  text: ReleaseText;
  version: string;
}

function AskedFor({ requests }: { requests: readonly WrittenForRequest[] }) {
  const listed = requests.slice(0, MAX_LISTED_REQUESTS);
  const unlisted = requests.length - listed.length;
  return (
    <ul className="flex list-disc flex-col gap-1 ps-5">
      {listed.map(({ id, title }) => (
        <Text as="li" key={id}>
          {title}
        </Text>
      ))}
      {unlisted > 0 ? <Text as="li">and {unlisted} more</Text> : null}
    </ul>
  );
}

function EmailBody({
  requests,
  text,
  version,
}: Omit<ReleaseEmailProps, "org">) {
  const title = `${text.title || "Untitled"}${version ? ` (${version})` : ""}`;
  const excerpt = releaseExcerpt(text.description, EXCERPT_LENGTH);
  return (
    <div className="flex flex-col gap-4">
      <Heading className="text-pretty break-words" level={2} size="heading-2">
        {requests ? "What you asked for shipped" : title}
      </Heading>
      {requests ? (
        <>
          <AskedFor requests={requests} />
          <Text as="p">
            {wordFor(requests.length, "It is", "They are")} part of{" "}
            <Text as="span" weight="semibold">
              {title}
            </Text>
            .
          </Text>
        </>
      ) : null}
      {excerpt ? <Text as="p">{excerpt}</Text> : null}
      <span className="bg-graphite text-cream self-start rounded-md px-4 py-2.5">
        <Text as="span" weight="medium">
          Read the release
        </Text>
      </span>
    </div>
  );
}

/** The email, with the words the backend sends. */
export function ReleaseEmail({
  org,
  requests,
  text,
  version,
}: ReleaseEmailProps) {
  const title = text.title || "Untitled";
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-[5rem_1fr] gap-y-1">
        <Text as="dt" size="label" tone="muted">
          From
        </Text>
        <Text as="dd" size="label">
          {org.name}
        </Text>
        <Text as="dt" size="label" tone="muted">
          Subject
        </Text>
        <Text as="dd" className="break-words" size="label">
          {requests ? `What you asked for shipped: ${title}` : title}
        </Text>
      </dl>
      <div className="bg-card shadow-raised flex flex-col gap-8 rounded-xl px-6 py-8 sm:px-10">
        <Text as="p" className="text-center" size="body-lg" weight="semibold">
          {org.name}
        </Text>
        <EmailBody requests={requests} text={text} version={version} />
        <div className="border-line flex flex-col items-center gap-1 border-t pt-5 text-center">
          <Text as="p" size="caption" tone="muted">
            {requests
              ? `You get this email because you asked ${org.name} for this, voted for it or follow it.`
              : `You get this email because you subscribed to the ${org.name} changelog.`}
          </Text>
          <Text as="p" size="caption" tone="muted">
            <u>Unsubscribe</u>
          </Text>
          {org.hideBranding ? null : (
            <Text as="p" size="caption" tone="muted">
              Sent with Reflet
            </Text>
          )}
        </div>
      </div>
    </div>
  );
}

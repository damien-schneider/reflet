import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import type { ReactNode } from "react";
import { Notice } from "@/components/state/notice";
import type { IdeaDetail } from "@/features/portal/idea/use-idea";
import type { PortalLinks } from "@/features/portal/lib/portal-links";
import { stagePublicWording } from "@/lib/stage";

const releaseName = ({
  title,
  version,
}: {
  title: string;
  version: string | null;
}) => (version ? `${version}, ${title}` : title);

function Fact({ children, name }: { children: ReactNode; name: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <Text as="dt" className="w-24 shrink-0" size="label" tone="muted">
        {name}
      </Text>
      <Text as="dd" className="min-w-0" size="label">
        {children}
      </Text>
    </div>
  );
}

/** Where the idea is today, in words anybody understands. */
export function IdeaStanding({
  idea,
  links,
}: {
  idea: IdeaDetail;
  links: PortalLinks;
}) {
  const milestones = idea.milestones.filter(({ isPublic }) => isPublic);
  const { mergedInto, release } = idea;
  return (
    <div className="flex flex-col gap-3">
      {mergedInto ? (
        <Notice>
          The team put this together with{" "}
          <TextLink render={<Link href={links.idea(mergedInto._id)} />}>
            {mergedInto.title}
          </TextLink>
          . Votes count there.
        </Notice>
      ) : null}
      <dl className="flex flex-col gap-1.5">
        <Fact name="Status">{stagePublicWording(idea.status)}</Fact>
        {release?.publishedAt ? (
          <Fact name="Shipped in">
            <TextLink render={<Link href={links.release(release._id)} />}>
              {releaseName(release)}
            </TextLink>
          </Fact>
        ) : null}
        {milestones.length > 0 ? (
          <Fact name="Milestone">
            {milestones.map(({ name }) => name).join(", ")}
          </Fact>
        ) : null}
        {idea.tags.length > 0 ? (
          <Fact name="Tags">
            {idea.tags.map(({ name }) => name).join(", ")}
          </Fact>
        ) : null}
      </dl>
    </div>
  );
}

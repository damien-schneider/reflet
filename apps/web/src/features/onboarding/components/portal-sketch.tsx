import { Text } from "@ctrl-ui/react/ui/typography";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import type { SetupFacts } from "@/features/onboarding/lib/setup-steps";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";

interface PortalSketchProps {
  firstRequest: SetupFacts["firstRequest"];
  org: Pick<MemberOrganization, "logo" | "name">;
}

/** What a visitor meets on the portal, with the logo and request you gave it. */
export function PortalSketch({ firstRequest, org }: PortalSketchProps) {
  return (
    <div
      aria-label={`How visitors see the portal of ${org.name}`}
      className="bg-hover flex min-h-137 min-w-0 flex-1 items-center justify-center rounded-2xl px-6"
      role="img"
    >
      <div
        aria-hidden="true"
        className="bg-background shadow-raised flex w-full max-w-100 flex-col gap-5 rounded-2xl p-5"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <OrgAvatar org={org} size="md" />
          <Text as="span" className="truncate" size="heading-3">
            {org.name}
          </Text>
        </span>
        <Text as="span" size="heading-2">
          What could we improve?
        </Text>
        <div className="flex flex-col gap-3">
          <span className="bg-well flex rounded-xl px-4.5 py-3.5">
            <Text as="span" tone="muted">
              Describe your idea…
            </Text>
          </span>
          <span className="bg-graphite text-cream flex h-9 items-center self-end rounded-lg px-4">
            <Text as="span" weight="medium">
              Post idea
            </Text>
          </span>
        </div>
        {firstRequest ? (
          <span
            className="animate-in fade-in slide-in-from-bottom-1 border-line flex items-center gap-3 border-t pt-4 duration-300 motion-reduce:animate-none"
            key={firstRequest.id}
          >
            <Text as="span" className="line-clamp-2 min-w-0" weight="medium">
              {firstRequest.title}
            </Text>
          </span>
        ) : null}
      </div>
    </div>
  );
}

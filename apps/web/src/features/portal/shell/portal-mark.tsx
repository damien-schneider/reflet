import { Text } from "@ctrl-ui/react/ui/typography";
import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import Image from "next/image";

const PIXELS = 32;

/** The customer's own sign above the door: their logo, or their first letter. */
export function PortalMark({
  org,
}: {
  org: Pick<PublicOrganization, "logo" | "name">;
}) {
  if (org.logo) {
    return (
      <Image
        alt=""
        className="size-7 shrink-0 rounded-lg object-contain md:size-8"
        height={PIXELS}
        src={org.logo}
        unoptimized
        width={PIXELS}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="bg-primary text-primary-foreground grid size-7 shrink-0 place-items-center rounded-full md:size-8"
    >
      <Text as="span" size="label" weight="semibold">
        {org.name.trim().charAt(0).toUpperCase()}
      </Text>
    </span>
  );
}

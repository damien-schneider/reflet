import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import Image from "next/image";

const SIZES = {
  header: { box: "size-7 md:size-8", pixels: 32, text: "label" },
  message: { box: "size-9", pixels: 36, text: "body" },
  profile: { box: "size-13", pixels: 52, text: "heading-3" },
} as const;

/** The customer's own sign above the door: their logo, or their first letter. */
export function PortalMark({
  org,
  size = "header",
}: {
  org: Pick<PublicOrganization, "logo" | "name">;
  size?: keyof typeof SIZES;
}) {
  const { box, pixels, text } = SIZES[size];
  if (org.logo) {
    return (
      <Image
        alt=""
        className={cn("shrink-0 rounded-lg object-contain", box)}
        height={pixels}
        src={org.logo}
        unoptimized
        width={pixels}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-primary text-primary-foreground grid shrink-0 place-items-center rounded-full",
        box
      )}
    >
      <Text as="span" size={text} weight="semibold">
        {org.name.trim().charAt(0).toUpperCase()}
      </Text>
    </span>
  );
}

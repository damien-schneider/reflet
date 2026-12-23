import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import Image from "next/image";

const SIZES = {
  lg: { box: "size-10 rounded-md", px: 40, text: "heading-3" },
  md: { box: "size-8 rounded-sm", px: 32, text: "body" },
  sm: { box: "size-5 rounded-[5px]", px: 20, text: "micro" },
} as const;

interface OrgAvatarProps {
  /** Layout only. */
  className?: string;
  org?: { logo?: string | null; name: string } | null;
  size: keyof typeof SIZES;
}

/** The mark of a workspace: its logo, or its first letter. Decorative. */
export function OrgAvatar({ className, org, size }: OrgAvatarProps) {
  const { box, px, text } = SIZES[size];
  if (org?.logo) {
    return (
      <Image
        alt=""
        className={cn(
          "outline-line shrink-0 object-contain outline outline-1 -outline-offset-1",
          box,
          className
        )}
        height={px}
        src={org.logo}
        width={px}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-graphite text-cream grid shrink-0 place-items-center",
        box,
        className
      )}
    >
      <Text as="span" size={text} weight="semibold">
        {org?.name.trim().charAt(0).toUpperCase()}
      </Text>
    </span>
  );
}

import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

export interface Guide {
  /** What it is for, in one line. */
  description: string;
  href: string;
  title: string;
}

/** Ways to go from here. The whole row is the link. */
export function GuideRows({ guides }: { guides: readonly Guide[] }) {
  return (
    <ul className="-mx-4 flex flex-col">
      {guides.map(({ description, href, title }) => (
        <li key={href}>
          <Link
            className="group/guide hover:bg-hover focus-visible:outline-ring ease-standard flex items-center gap-4 rounded-xl px-4 py-3 transition-colors duration-(--duration-fast) focus-visible:outline-2"
            href={href}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <Text weight="medium">{title}</Text>
              <Text className="text-pretty" size="label" tone="muted">
                {description}
              </Text>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="text-muted-foreground ease-standard size-4 shrink-0 transition-transform duration-(--duration-fast) group-hover/guide:translate-x-0.5 motion-reduce:transition-none"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

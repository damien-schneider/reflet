import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowRight,
  BracketsCurly,
  ChatTeardropText,
  Kanban,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { REFERENCE_PAGES } from "@/components/docs/catalogue/reference-pages";
import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { START_PAGES } from "@/components/docs/catalogue/start-pages";
import { WIDGET_PAGES } from "@/components/docs/catalogue/widget-pages";

interface GuideCardProps {
  description: string;
  icon: Icon;
  links: readonly { href: string; label: string }[];
  title: string;
}

const CARDS: readonly GuideCardProps[] = [
  {
    description:
      "A widget on any site, or the SDK in React for drawing and the element picker.",
    icon: ChatTeardropText,
    links: [
      { href: WIDGET_PAGES.choose.href, label: "Choose a widget" },
      { href: SDK_PAGES.installation.href, label: "Install the SDK" },
      {
        href: `${SDK_PAGES.installation.href}#user-signing`,
        label: "Sign your users",
      },
    ],
    title: "Collect in your app",
  },
  {
    description:
      "Review requests, plan the roadmap, reply to support and publish releases.",
    icon: Kanban,
    links: [
      { href: START_PAGES.usingReflet.href, label: "Set up your workspace" },
      {
        href: `${START_PAGES.usingReflet.href}#review`,
        label: "Triage and duplicates",
      },
      {
        href: `${START_PAGES.usingReflet.href}#releases`,
        label: "Publish a release",
      },
    ],
    title: "Run your board",
  },
  {
    description:
      "Read and write everything with a secret key, or let a coding agent work the queue.",
    icon: BracketsCurly,
    links: [
      { href: REFERENCE_PAGES.api.href, label: "REST API" },
      { href: REFERENCE_PAGES.webhooks.href, label: "Webhooks" },
      { href: `${REFERENCE_PAGES.cli.href}#workflow`, label: "CLI for agents" },
    ],
    title: "Build on Reflet",
  },
];

function GuideCard({
  description,
  icon: CardIcon,
  links,
  title,
}: GuideCardProps) {
  return (
    <li className="bg-card shadow-raised flex flex-col gap-4 rounded-2xl p-6">
      <div className="flex flex-col gap-2.5">
        <Heading
          className="flex items-center gap-2.5"
          level={3}
          size="heading-4"
          weight="semibold"
        >
          <CardIcon
            aria-hidden="true"
            className="text-muted-foreground size-4 shrink-0"
          />
          {title}
        </Heading>
        <Text as="p" className="text-pretty" size="label" tone="muted">
          {description}
        </Text>
      </div>
      <ul className="-mx-2 mt-auto flex flex-col">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link
              className="group/guide focus-visible:outline-ring flex min-h-7 items-center gap-2 rounded-sm px-2 focus-visible:outline-2 pointer-coarse:min-h-11"
              href={href}
            >
              <Text size="label" weight="medium">
                {label}
              </Text>
              <ArrowRight
                aria-hidden="true"
                className="text-muted-foreground ease-standard size-3 transition-transform duration-(--duration-fast) group-hover/guide:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </li>
        ))}
      </ul>
    </li>
  );
}

export function GuideCards() {
  return (
    <ul className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
      {CARDS.map((card) => (
        <GuideCard key={card.title} {...card} />
      ))}
    </ul>
  );
}

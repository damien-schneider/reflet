import { Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import { ArrowCounterClockwise, Globe, LockKey } from "@phosphor-icons/react";

const FACTS: readonly { icon: Icon; text: string; title: string }[] = [
  {
    icon: Globe,
    text: "Goes in the widget and the SDK. Anyone can read it in the page, so limit it to your domains.",
    title: "Public key, fb_pub",
  },
  {
    icon: LockKey,
    text: "Stays on your server to sign users, or in the CLI for agents. Whoever has it can read and change this workspace.",
    title: "Secret key, fb_sec",
  },
  {
    icon: ArrowCounterClockwise,
    text: "A key that’s off refuses every request at once. Turn it back on to restore it, nothing is lost.",
    title: "Turned off",
  },
];

export function KeyExplainer() {
  return (
    <ul className="grid gap-x-10 gap-y-6 md:grid-cols-3">
      {FACTS.map(({ icon: FactIcon, text, title }) => (
        <li className="flex gap-3" key={title}>
          <span className="bg-pill text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-sm">
            <FactIcon aria-hidden="true" className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <Text as="p" size="label" weight="medium">
              {title}
            </Text>
            <Text as="p" className="text-pretty" size="label" tone="muted">
              {text}
            </Text>
          </div>
        </li>
      ))}
    </ul>
  );
}

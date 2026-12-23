import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import type { ReactNode } from "react";

const KEYS: readonly { description: ReactNode; name: string }[] = [
  {
    description:
      "Public key. Safe in the browser, in the widget and the SDK. Limit it to your domains.",
    name: "fb_pub_…",
  },
  {
    description:
      "Secret key. On your server or in the CLI only. It signs users and calls the REST API.",
    name: "fb_sec_…",
  },
  {
    description: (
      <>
        What your server hands the widget so signed-in people can vote, comment
        and follow.{" "}
        <TextLink render={<Link href="/docs/sdk/installation#user-signing" />}>
          How to make one
        </TextLink>
      </>
    ),
    name: "userToken",
  },
];

export function KeyGuide() {
  return (
    <dl className="grid gap-x-11 gap-y-6 md:grid-cols-3">
      {KEYS.map(({ description, name }) => (
        <div className="flex flex-col gap-1.5" key={name}>
          <Text as="dt" mono size="label" weight="medium">
            {name}
          </Text>
          <Text as="dd" className="text-pretty" size="label" tone="muted">
            {description}
          </Text>
        </div>
      ))}
    </dl>
  );
}

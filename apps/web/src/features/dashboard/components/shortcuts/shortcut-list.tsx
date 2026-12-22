import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { Fragment, useId } from "react";
import type { Shortcut, ShortcutGroup } from "@/store/page-shortcuts";

const LINK_WORDS = { after: "then", or: "or", with: null } as const;

function Keys({ keys, link = "after" }: Pick<Shortcut, "keys" | "link">) {
  const word = LINK_WORDS[link];
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {keys.map((key, index) => (
        <Fragment key={key}>
          {index > 0 && word ? (
            <Text as="span" size="caption" tone="muted">
              {word}
            </Text>
          ) : null}
          <Kbd>{key}</Kbd>
        </Fragment>
      ))}
    </span>
  );
}

export function ShortcutList({ shortcuts, title }: ShortcutGroup) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="flex break-inside-avoid flex-col gap-1 pb-6"
    >
      <Heading id={headingId} level={3} size="label" weight="semibold">
        {title}
      </Heading>
      <dl>
        {shortcuts.map(({ keys, label, link }) => (
          <div
            className="flex min-h-8 items-center justify-between gap-4"
            key={label}
          >
            <Text as="dt" size="body" tone="muted">
              {label}
            </Text>
            <dd>
              <Keys keys={keys} link={link} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

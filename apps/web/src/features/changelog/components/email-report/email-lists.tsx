"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { RowCard, RowTitle } from "@/components/list/rows/row-card";
import { SectionHead } from "@/components/page/section/section-head";
import type {
  Problem,
  TypeRow,
} from "@/features/changelog/lib/email-report/email-report";

/** Everything the workspace sends, release emails included. */
export function EmailKinds({ rows }: { rows: readonly TypeRow[] }) {
  if (rows.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="email-kinds" className="flex flex-col gap-4">
      <SectionHead id="email-kinds" title="Every email from this workspace" />
      <RowCard label="Kinds of email">
        {rows.map(({ detail, label, type }) => (
          <li
            className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 px-4 py-3"
            key={type}
          >
            <Text weight="medium">{label}</Text>
            <Text numeric size="label" tone="muted">
              {detail}
            </Text>
          </li>
        ))}
      </RowCard>
    </section>
  );
}

/** Whom to write to another way. */
export function EmailProblems({ problems }: { problems: readonly Problem[] }) {
  if (problems.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="email-problems" className="flex flex-col gap-4">
      <SectionHead
        hint="Among your 100 newest emails. An address that refuses one gets no more."
        id="email-problems"
        title="Did not arrive"
      />
      <RowCard label="Emails that did not arrive">
        {problems.map(({ detail, id, to }) => (
          <li className="px-4 py-3" key={id}>
            <RowTitle sub={detail} title={to} />
          </li>
        ))}
      </RowCard>
    </section>
  );
}

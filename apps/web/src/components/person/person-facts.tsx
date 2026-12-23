import { Text } from "@ctrl-ui/react/ui/typography";
import type { PersonTrust } from "@/lib/person";
import { factsHeading, personFirstName } from "@/lib/person";

export interface PersonFact {
  label: string;
  value: string;
}

const EMPTY_TEXT: Record<PersonTrust, (firstName: string | null) => string> = {
  portal: (firstName) =>
    `Nothing. ${firstName ?? "They"} signed in on your portal, so Reflet only has the account.`,
  unverified: () => "Your app sent a name and nothing else.",
  verified: () => "Your app sent a name and nothing else.",
  visitor: () => "Nothing yet.",
};

interface PersonFactsProps {
  facts: readonly PersonFact[];
  name?: string | null;
  trust: PersonTrust;
}

export function PersonFacts({ facts, name, trust }: PersonFactsProps) {
  return (
    <section className="flex flex-col gap-2">
      <Text size="caption" tone="muted" weight="medium">
        {factsHeading(trust)}
      </Text>
      {facts.length === 0 ? (
        <Text size="label" tone="muted">
          {EMPTY_TEXT[trust](personFirstName({ name }))}
        </Text>
      ) : (
        <dl className="grid grid-cols-[fit-content(7rem)_1fr] gap-x-3 gap-y-1.5">
          {facts.map((fact) => (
            <div className="contents" key={fact.label}>
              <Text
                as="dt"
                className="min-w-18 break-words"
                size="label"
                tone="muted"
              >
                {fact.label}
              </Text>
              <Text
                as="dd"
                className="line-clamp-2 min-w-0 break-words"
                size="label"
              >
                {fact.value}
              </Text>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

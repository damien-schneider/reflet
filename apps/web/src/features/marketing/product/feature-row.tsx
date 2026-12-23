import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { Check } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { PageLink } from "@/features/marketing/page/page-link";
import type { FEATURE_STEPS } from "@/features/marketing/product/feature-steps";

interface FeatureRowProps {
  /** The part of the product you can try. */
  children: ReactNode;
  number: number;
  step: (typeof FEATURE_STEPS)[number];
}

/** One step of the loop. The copy changes side from one row to the next. */
export function FeatureRow({ children, number, step }: FeatureRowProps) {
  const { aliases, body, id, link, name, points, title } = step;
  const titleId = `${id}-title`;
  return (
    <section
      aria-labelledby={titleId}
      className="group/step scroll-mt-32 py-12 lg:py-14"
      id={id}
    >
      {aliases.map((alias) => (
        <span className="block scroll-mt-32" id={alias} key={alias} />
      ))}
      <div className="grid items-center gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:group-even/step:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
        <div className="flex flex-col gap-4.5 lg:group-even/step:order-last">
          <Text size="label" tone="success" weight="medium">
            {number} · {name}
          </Text>
          <Heading id={titleId} level={2} size="heading-2">
            {title.map((line) => (
              <span className="block" key={line}>
                {line}{" "}
              </span>
            ))}
          </Heading>
          <div className="text-prose">
            <Text
              as="p"
              className="text-pretty [--text-body-lg:1.0625rem]"
              size="body-lg"
            >
              {body}
            </Text>
          </div>
          <ul className="flex flex-col gap-2.5 pt-2">
            {points.map((point) => (
              <li className="flex items-start gap-2.5" key={point}>
                <Check
                  aria-hidden
                  className="text-olive mt-0.75 shrink-0"
                  size={14}
                  weight="bold"
                />
                <Text className="text-pretty" size="label">
                  {point}
                </Text>
              </li>
            ))}
          </ul>
          <span className="flex">
            <PageLink {...link} />
          </span>
        </div>
        {children}
      </div>
    </section>
  );
}

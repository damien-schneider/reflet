"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useEffect, useState } from "react";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import type { FeatureStepId } from "@/features/marketing/product/feature-steps";
import { FEATURE_STEPS } from "@/features/marketing/product/feature-steps";

/** A step is current while it crosses this band, a third down the screen. */
const READING_BAND = "-35% 0px -60% 0px";

function useCurrentStep() {
  const [current, setCurrent] = useState<FeatureStepId | null>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          const step = FEATURE_STEPS.find(({ id }) => id === target.id);
          if (step && isIntersecting) {
            setCurrent(step.id);
          } else if (step) {
            setCurrent((last) => (last === step.id ? null : last));
          }
        }
      },
      { rootMargin: READING_BAND }
    );
    for (const { id } of FEATURE_STEPS) {
      const section = document.getElementById(id);
      if (section) {
        observer.observe(section);
      }
    }
    return () => observer.disconnect();
  }, []);
  return current;
}

/** The six steps as one line. It stays in view and shows where you are. */
export function StepsNav() {
  const current = useCurrentStep();
  return (
    <nav
      aria-label="The six steps"
      className="bg-background/90 z-20 backdrop-blur-sm lg:sticky lg:top-19"
    >
      <MarketingContainer>
        <ol className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-8">
          {FEATURE_STEPS.map(({ id, index, name }, position) => (
            <li key={id}>
              <a
                aria-current={current === id ? "step" : undefined}
                className="group/link focus-visible:outline-ring flex min-h-11 flex-col gap-0.5 rounded-sm py-3 focus-visible:outline-2"
                href={`#${id}`}
              >
                <span className="flex items-baseline gap-2">
                  <Text numeric size="caption" tone="muted" weight="medium">
                    {position + 1}
                  </Text>
                  <Text size="label" weight="medium">
                    {name}
                  </Text>
                </span>
                <Text size="caption" tone="muted">
                  {index}
                </Text>
                <span
                  aria-hidden="true"
                  className={cn(
                    "ease-emphasized mt-2 hidden h-0.5 origin-left rounded-full transition-[scale,background-color] duration-(--duration-slow) motion-reduce:transition-none lg:block",
                    current === id
                      ? "bg-primary scale-x-100"
                      : "bg-line scale-x-0 group-hover/link:scale-x-100"
                  )}
                />
              </a>
            </li>
          ))}
        </ol>
      </MarketingContainer>
    </nav>
  );
}

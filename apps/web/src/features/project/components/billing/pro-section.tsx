import { Text } from "@ctrl-ui/react/ui/typography";
import { Check } from "@phosphor-icons/react";
import type { CompareCell } from "@/features/marketing/pricing/compare/compare-data";
import { COMPARE_DIFFERENCES } from "@/features/marketing/pricing/compare/compare-data";
import { SettingsSection } from "@/features/project/components/settings-page";

const DIFFERENCES = COMPARE_DIFFERENCES.flatMap(({ rows }) => rows);

function ProValue({ free, pro }: { free: CompareCell; pro: CompareCell }) {
  if (typeof pro !== "string") {
    return (
      <Check
        aria-label="Included"
        className="text-success-text size-4"
        role="img"
        weight="bold"
      />
    );
  }
  return (
    <Text className="text-end">
      {pro} <Text tone="muted">instead of {free}</Text>
    </Text>
  );
}

/** What Pro changes compared to what the workspace has now. */
export function ProSection() {
  return (
    <SettingsSection layout="beside" title="What Pro adds">
      <dl className="divide-line -mt-2 flex flex-col divide-y">
        {DIFFERENCES.map(({ label, plans }) => (
          <div
            className="flex min-h-10 items-center justify-between gap-6 py-2"
            key={label}
          >
            <dt>
              <Text>{label}</Text>
            </dt>
            <dd className="flex justify-end">
              <ProValue free={plans.free} pro={plans.pro} />
            </dd>
          </div>
        ))}
      </dl>
    </SettingsSection>
  );
}

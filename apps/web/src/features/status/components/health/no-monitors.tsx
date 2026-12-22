"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { UptimeBoard } from "@/components/status/uptime/uptime-board";
import type { UptimeBucket } from "@/components/status/uptime/uptime-days";
import { UptimeRow } from "@/components/status/uptime/uptime-row";
import { useUptimeScrub } from "@/components/status/uptime/use-uptime-scrub";
import {
  AddressField,
  submitWords,
} from "@/features/status/components/add-monitor/address-field";
import { useAddMonitor } from "@/features/status/components/add-monitor/use-add-monitor";
import type { HealthScope } from "@/features/status/lib/health/health-types";

const MINUTE_MS = 60_000;
const SAMPLE_CHECKS = 288;
/** Days ago: one slow afternoon and one short outage, to show how they look. */
const SAMPLE_SLOW = 24;
const SAMPLE_DOWN = 61;

const sampleBuckets = (dates: readonly string[]): UptimeBucket[] =>
  dates.map((date, index) => {
    const daysAgo = dates.length - 1 - index;
    const isDown = daysAgo === SAMPLE_DOWN;
    return {
      checks: SAMPLE_CHECKS,
      date,
      downMs: isDown ? 40 * MINUTE_MS : 0,
      maintenanceChecks: 0,
      slowChecks: 0,
      slowMs: daysAgo === SAMPLE_SLOW ? 10 * MINUTE_MS : 0,
      trouble: null,
      upChecks: isDown ? SAMPLE_CHECKS - 8 : SAMPLE_CHECKS,
    };
  });

function SampleBoard() {
  const scrub = useUptimeScrub(90);
  return (
    <figure
      aria-label="An example of a monitor after 90 days"
      className="flex flex-col gap-4 opacity-60"
    >
      <Text as="p" size="label" tone="muted">
        After a while it looks like this. Move along the dots to read a day.
      </Text>
      <UptimeBoard scrub={scrub}>
        <UptimeRow
          address="api.example.com"
          buckets={sampleBuckets(scrub.dates)}
          createdAt={0}
          meta="142 ms"
          name="Example API"
          now="up"
          scrub={scrub}
        />
      </UptimeBoard>
    </figure>
  );
}

function FirstMonitor({ scope }: { scope: HealthScope }) {
  const form = useAddMonitor({
    onAdded: () => undefined,
    organizationId: scope.organizationId,
  });
  return (
    <form
      className="flex max-w-lg flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
    >
      <AddressField form={form} />
      <Button
        className="self-start"
        disabled={
          form.draft.url.trim() === "" ||
          form.isSaving ||
          form.test.state === "running"
        }
        size="md"
        tone="primary"
        type="submit"
        variant="solid"
      >
        {submitWords(form)}
      </Button>
    </form>
  );
}

/** The first monitor is added right here, not behind a button. */
export function NoMonitors({ scope }: { scope: HealthScope }) {
  return (
    <div className="flex flex-col gap-14">
      {scope.isAdmin ? (
        <FirstMonitor scope={scope} />
      ) : (
        <ReadOnlyNotice
          membersHref={`/dashboard/${scope.orgSlug}/project/members`}
          toDo="add the first monitor"
        />
      )}
      <SampleBoard />
    </div>
  );
}

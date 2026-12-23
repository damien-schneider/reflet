"use client";

import { Chart, ChartPlot } from "@ctrl-ui/react/ui/chart";
import { lineChart } from "@ctrl-ui/react/ui/chart-cartesian";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  formatLatency,
  formatUtcTime,
} from "@/components/status/uptime/uptime-format";
import type { Monitor } from "@/features/status/lib/health/health-types";

const CHART_HEIGHT = 96;
const ENOUGH_TO_DRAW = 2;

/** The last day, one point an hour. */
export function LatencyChart({
  latencyByHour,
}: Pick<Monitor, "latencyByHour">) {
  if (latencyByHour.length < ENOUGH_TO_DRAW) {
    return (
      <Text as="p" size="label" tone="muted">
        A line appears here after two hours of answers.
      </Text>
    );
  }
  const definition = lineChart({
    data: latencyByHour.map((hour) => ({
      hour: `${formatUtcTime(hour.hourStart)} UTC`,
      responseTime: hour.responseTimeMs,
    })),
    formatValue: formatLatency,
    series: [
      { color: "var(--olive)", key: "responseTime", label: "Response time" },
    ],
    x: "hour",
    xScale: { axis: false },
    yScale: { axis: false },
  });
  const slowest = Math.max(...latencyByHour.map((hour) => hour.responseTimeMs));
  const fastest = Math.min(...latencyByHour.map((hour) => hour.responseTimeMs));
  return (
    <figure className="flex flex-col gap-2">
      <Chart>
        <ChartPlot
          ariaLabel={`Response time over the last 24 hours, from ${formatLatency(fastest)} to ${formatLatency(slowest)}`}
          definition={definition}
          height={CHART_HEIGHT}
        />
      </Chart>
      <figcaption className="flex items-center justify-between">
        <Text as="span" size="caption" tone="muted">
          24 hours ago
        </Text>
        <Text as="span" numeric size="caption" tone="muted">
          {formatLatency(fastest)} to {formatLatency(slowest)}
        </Text>
        <Text as="span" size="caption" tone="muted">
          Now
        </Text>
      </figcaption>
    </figure>
  );
}

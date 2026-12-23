import { Text } from "@ctrl-ui/react/ui/typography";
import { Crosshair, EnvelopeSimple, GitMerge } from "@phosphor-icons/react";
import { shippedSubject } from "@reflet/backend/convex/notifications/told_words";
import type { StationName } from "@/features/homepage/components/full-circle/circle-stations";
import { RELEASE } from "@/features/homepage/components/tell/tell-audiences";

/** What each station leaves behind, as it looks in the product. */
export function CircleProof({ station }: { station: StationName }) {
  switch (station) {
    case "Report":
      return (
        <span className="bg-graphite text-cream inline-flex items-center gap-2 rounded-sm py-1.5 pr-3 pl-2.5">
          <Crosshair aria-hidden size={14} />
          <Text size="caption" weight="medium">
            button “Export”
          </Text>
          <Text mono size="micro">
            ExportMenu
          </Text>
        </span>
      );
    case "Sort":
      return (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="bg-pill rounded-full px-2.5 py-1">
            <Text size="caption" weight="medium">
              Bug
            </Text>
          </span>
          <span className="text-muted-foreground flex items-start gap-1.5">
            <GitMerge aria-hidden className="mt-0.5 shrink-0" size={14} />
            <Text size="caption">
              Asked before as “Export button does nothing on Safari”
            </Text>
          </span>
        </span>
      );
    case "Fix":
      return (
        <span className="flex flex-col gap-0.5">
          <Text mono size="caption">
            $ reflet feedback claim-next
          </Text>
          <Text mono size="caption" tone="muted">
            Claimed for 2h by ana@acme-mbp
          </Text>
          <Text mono size="caption" tone="success">
            PR #486 merged
          </Text>
        </span>
      );
    default:
      return (
        <span className="flex items-start gap-2">
          <EnvelopeSimple aria-hidden className="mt-0.5 shrink-0" size={16} />
          <span className="flex flex-col">
            <Text size="label" weight="medium">
              {shippedSubject(RELEASE.title)}
            </Text>
            <Text size="caption" tone="muted">
              To voters and followers of the request
            </Text>
          </span>
        </span>
      );
  }
}

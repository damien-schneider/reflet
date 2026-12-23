"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { DownloadSimple } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useConvex } from "convex/react";
import { useRef, useState } from "react";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import {
  exportFileName,
  responsesToCsv,
} from "@/features/surveys/lib/responses/responses-csv";
import type { ResultsPeriod } from "@/features/surveys/lib/results/analytics-types";
import { countText } from "@/lib/count-words";
import { withPending } from "@/lib/with-pending";

const UTF8_BYTE_ORDER_MARK = "\uFEFF";
/** What the link holds until there are responses to save. */
const EMPTY_CSV = "data:text/csv,";

interface ExportResponsesButtonProps {
  period: ResultsPeriod;
  survey: FlowSurvey;
}

/** Hands the file to the browser through a link the page already holds. */
const saveCsv = (link: HTMLAnchorElement, csv: string, fileName: string) => {
  const url = URL.createObjectURL(
    new Blob([UTF8_BYTE_ORDER_MARK, csv], { type: "text/csv;charset=utf-8" })
  );
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

export function ExportResponsesButton({
  period,
  survey,
}: ExportResponsesButtonProps) {
  const convex = useConvex();
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const exportResponses = () =>
    withPending(setIsExporting, async () => {
      try {
        const result = await convex.query(api.surveys.queries.exportResponses, {
          period,
          surveyId: survey._id,
        });
        // Whoever left the page meanwhile gets no file, so nothing to explain.
        if (!linkRef.current) {
          return;
        }
        const endings = new Map(
          survey.endings.map(({ id, title }) => [id, title])
        );
        saveCsv(
          linkRef.current,
          responsesToCsv(result, endings),
          exportFileName(survey.title, Date.now())
        );
        if (result.truncated) {
          toast.warning(
            `The file holds the newest ${countText(result.rows.length)} responses`,
            { description: "Pick a shorter period to export the others." }
          );
        }
      } catch {
        toast.error("Couldn’t export the responses. Try again.");
      }
    });

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              aria-busy={isExporting}
              aria-label="Export CSV"
              disabled={isExporting}
              focusableWhenDisabled
              iconOnly
              onClick={exportResponses}
              size="sm"
              variant="ghost"
            >
              <DownloadSimple aria-hidden="true" />
            </Button>
          }
        />
        <TooltipContent>Export CSV</TooltipContent>
      </Tooltip>
      <a download hidden href={EMPTY_CSV} ref={linkRef}>
        Export CSV
      </a>
    </>
  );
}

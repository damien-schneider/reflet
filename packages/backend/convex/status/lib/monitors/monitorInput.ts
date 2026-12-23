import { ConvexError } from "convex/values";
import {
  MAX_MONITOR_KEYWORD_LENGTH,
  MAX_TITLE_LENGTH,
} from "../../../shared/constants";
import { validateInputLength } from "../../../shared/validators";

const MAX_EXPECTED_STATUS_CODES = 10;
export const parseExpectedStatusCodes = (
  codes: number[] | null | undefined
): number[] | undefined => {
  if (!codes) {
    return undefined;
  }
  const uniqueCodes = [...new Set(codes)].sort((a, b) => a - b);
  if (uniqueCodes.length === 0) {
    throw new ConvexError("Add at least one expected status code");
  }
  if (uniqueCodes.length > MAX_EXPECTED_STATUS_CODES) {
    throw new ConvexError(
      `Add at most ${MAX_EXPECTED_STATUS_CODES} expected status codes`
    );
  }
  if (
    uniqueCodes.some(
      (code) => !Number.isInteger(code) || code < 100 || code > 599
    )
  ) {
    throw new ConvexError("Status codes must be whole numbers from 100 to 599");
  }
  return uniqueCodes;
};

export const parseBodyKeyword = (
  keyword: string | null | undefined
): string | undefined => {
  const trimmed = keyword?.trim();
  validateInputLength(trimmed, MAX_MONITOR_KEYWORD_LENGTH, "Keyword");
  return trimmed || undefined;
};

export const assertKeywordExpectsSuccess = ({
  bodyKeyword,
  expectedStatusCodes,
}: {
  bodyKeyword?: string;
  expectedStatusCodes?: number[];
}): void => {
  const expectsNonSuccess = expectedStatusCodes?.some(
    (code) => code < 200 || code > 299
  );
  if (bodyKeyword !== undefined && expectsNonSuccess) {
    throw new ConvexError(
      "Keyword checks read 2xx responses only, so expected status codes must be from 200 to 299"
    );
  }
};

/** A blank group name puts the monitor back with the ungrouped ones. */
export const parseGroupName = (
  groupName: string | null | undefined
): string | undefined => {
  const trimmed = groupName?.trim();
  validateInputLength(trimmed, MAX_TITLE_LENGTH, "Group");
  return trimmed || undefined;
};

/** Null goes back to the default. Left out, the threshold stays as it is. */
export const slowThresholdChange = (
  degradedResponseTimeMs: number | null | undefined
): { degradedResponseTimeMs?: number | undefined } => {
  if (degradedResponseTimeMs === undefined) {
    return {};
  }
  if (degradedResponseTimeMs !== null && !(degradedResponseTimeMs > 0)) {
    throw new ConvexError(
      "Slow response threshold must be a positive duration"
    );
  }
  return { degradedResponseTimeMs: degradedResponseTimeMs ?? undefined };
};

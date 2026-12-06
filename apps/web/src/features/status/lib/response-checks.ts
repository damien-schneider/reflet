const STATUS_CODE_SEPARATOR = /[\s,]+/;

export interface ResponseChecksDraft {
  keyword: string;
  statusCodes: string;
}

export interface ResponseChecks {
  bodyKeyword?: string;
  expectedStatusCodes?: number[];
}

export const EMPTY_RESPONSE_CHECKS_DRAFT: ResponseChecksDraft = {
  keyword: "",
  statusCodes: "",
};

export const responseChecksFromDraft = (
  draft: ResponseChecksDraft
): ResponseChecks => {
  const codes = draft.statusCodes
    .split(STATUS_CODE_SEPARATOR)
    .filter(Boolean)
    .map(Number);
  return {
    bodyKeyword: draft.keyword.trim() || undefined,
    expectedStatusCodes: codes.length > 0 ? codes : undefined,
  };
};

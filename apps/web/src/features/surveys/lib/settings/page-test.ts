import { matchesPageUrl } from "@reflet/survey-core";

export interface PageTest {
  message: string;
  outcome: "match" | "miss" | "unclear";
}

/** Whether a survey limited to these patterns shows on an address. */
export const testPage = (
  patterns: string,
  address: string
): PageTest | null => {
  const url = address.trim();
  if (url === "") {
    return null;
  }
  if (!URL.canParse(url)) {
    return {
      message: "Enter the whole address, starting with https://",
      outcome: "unclear",
    };
  }
  return matchesPageUrl(patterns, url)
    ? { message: "It shows on this page", outcome: "match" }
    : { message: "It does not show on this page", outcome: "miss" };
};

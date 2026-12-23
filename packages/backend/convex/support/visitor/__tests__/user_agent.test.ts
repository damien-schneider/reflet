import { expect, test } from "vitest";
import { parseUserAgent } from "../user_agent";

const CHROME = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0";

test.each([
  [
    `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${CHROME} Safari/537.36`,
    { browser: "Chrome 141", os: "macOS" },
  ],
  [
    `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Safari/537.36 Edg/141.0`,
    { browser: "Edge 141", os: "Windows" },
  ],
  [
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/18.6 Mobile/15E148 Safari/604.1",
    { browser: "Safari 18", os: "iOS" },
  ],
  [
    `Mozilla/5.0 (Linux; Android 15; SM-S921B) ${CHROME} SamsungBrowser/28.0 Mobile Safari/537.36`,
    { browser: "Samsung Internet 28", os: "Android" },
  ],
  [
    "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:143.0) Gecko/20100101 Firefox/143.0",
    { browser: "Firefox 143", os: "Linux" },
  ],
])("reads the browser and system of %s", (userAgent, expected) => {
  expect(parseUserAgent(userAgent)).toEqual(expected);
});

test("says nothing about an agent it does not know", () => {
  expect(parseUserAgent("curl/8.7.1")).toEqual({});
});

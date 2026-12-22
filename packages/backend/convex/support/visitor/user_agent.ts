export interface AgentInfo {
  browser?: string;
  os?: string;
}

// Order matters: Edge, Opera and Samsung Internet also announce themselves as Chrome.
const BROWSER_PATTERNS: [string, RegExp][] = [
  ["Edge", /Edg(?:e|A|iOS)?\/(\d+)/],
  ["Opera", /OPR\/(\d+)/],
  ["Samsung Internet", /SamsungBrowser\/(\d+)/],
  ["Firefox", /(?:Firefox|FxiOS)\/(\d+)/],
  ["Chrome", /(?:Chrome|CriOS)\/(\d+)/],
  ["Safari", /Version\/(\d+).*Safari/],
];

const OS_PATTERNS: [string, RegExp][] = [
  ["iOS", /iPhone|iPad|iPod/],
  ["Android", /Android/],
  ["Windows", /Windows NT/],
  ["macOS", /Mac OS X|Macintosh/],
  ["ChromeOS", /CrOS/],
  ["Linux", /Linux|X11/],
];

export const parseUserAgent = (userAgent: string): AgentInfo => {
  const info: AgentInfo = {
    os: OS_PATTERNS.find(([, pattern]) => pattern.test(userAgent))?.[0],
  };
  for (const [name, pattern] of BROWSER_PATTERNS) {
    const version = pattern.exec(userAgent)?.[1];
    if (version) {
      return { ...info, browser: `${name} ${version}` };
    }
  }
  return info;
};

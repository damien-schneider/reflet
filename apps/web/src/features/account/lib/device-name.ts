const MOBILE = /mobile|android|iphone|ipad/i;

/** Edge names itself Chrome too, and Chrome names itself Safari. */
const BROWSERS = [
  { name: "Edge", pattern: /edg/i },
  { name: "Chrome", pattern: /chrome/i },
  { name: "Firefox", pattern: /firefox/i },
  { name: "Safari", pattern: /safari/i },
] as const;

/** "Chrome on Desktop", from what a browser says about itself. */
export const deviceName = (userAgent: string | undefined): string => {
  if (!userAgent) {
    return "Unknown device";
  }
  const browser = BROWSERS.find(({ pattern }) => pattern.test(userAgent));
  const device = MOBILE.test(userAgent) ? "Mobile" : "Desktop";
  return `${browser?.name ?? "Browser"} on ${device}`;
};

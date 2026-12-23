/**
 * Where readers sit, on both sides of UTC:
 *
 *   describe.each(READER_ZONES)("in %s", (zone) => {
 *     beforeEach(() => { vi.stubEnv("TZ", zone); });
 */
export const READER_ZONES = [
  "America/New_York",
  "Europe/Paris",
  "Asia/Tokyo",
  "Pacific/Auckland",
] as const;

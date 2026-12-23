import { vi } from "vitest";

const MIN_WIDTH_REM = /min-width: (\d+)rem/;

/** Answers every media query as a screen of this width would. */
export function setViewportWidth(width: number) {
  vi.stubGlobal("matchMedia", (query: string) => {
    const minRem = Number(MIN_WIDTH_REM.exec(query)?.[1] ?? 0);
    return {
      addEventListener: vi.fn(),
      matches: width >= minRem * 16,
      media: query,
      removeEventListener: vi.fn(),
    };
  });
}

import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { RING_PATH, WORDMARK_PATH } from "@/components/brand/reflet-paths";
import { loadOgFonts, OG_FONT_FAMILY } from "./og-fonts";
import { OG_COLORS, OG_SIZE } from "./og-theme";

/** The logo as artwork, so it looks the same as in the navigation. */
const LOCKUP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 148 44" width="148" height="44"><rect width="44" height="44" rx="11" fill="${OG_COLORS.graphite}"/><path transform="scale(${44 / 512})" fill="${OG_COLORS.cream}" fill-rule="evenodd" d="${RING_PATH}"/><path transform="translate(58 7)scale(1.875)" fill="${OG_COLORS.title}" d="${WORDMARK_PATH}"/></svg>`;

export function OgLockup() {
  return (
    <div
      style={{
        backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(LOCKUP)}")`,
        backgroundSize: "148px 44px",
        height: 44,
        width: 148,
      }}
    />
  );
}

interface OgFrame {
  children: ReactNode;
  /** An image source from `ogCrowd`. */
  crowd: string;
}

/** Ground, crowd and type: what every link preview has in common. */
export async function renderOg({ children, crowd }: OgFrame) {
  return new ImageResponse(
    <div
      style={{
        backgroundColor: OG_COLORS.ground,
        backgroundImage: `url("${crowd}")`,
        backgroundSize: `${OG_SIZE.width}px ${OG_SIZE.height}px`,
        color: OG_COLORS.title,
        display: "flex",
        fontFamily: OG_FONT_FAMILY,
        height: "100%",
        width: "100%",
      }}
    >
      {children}
    </div>,
    { ...OG_SIZE, fonts: await loadOgFonts() }
  );
}

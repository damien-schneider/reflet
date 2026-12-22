import type { NextRequest } from "next/server";
import { ogCrowd } from "../og-crowd";
import { renderOg } from "../og-frame";
import { OG_COLORS, truncate } from "../og-theme";

export const runtime = "edge";

/** The people who asked, all turned green. */
const TOLD = 26;

/** The card people share when their request shipped. */
export function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const feedback = searchParams.get("feedback") ?? "Feature request";
  const release = searchParams.get("release");
  const team = searchParams.get("org");
  const source = [team, release && truncate(release, 60)]
    .filter(Boolean)
    .join(", ");

  return renderOg({
    children: (
      <div
        style={{
          alignItems: "center",
          display: "flex",
          flexDirection: "column",
          paddingTop: 64,
          width: "100%",
        }}
      >
        <span
          style={{
            background: OG_COLORS.brand,
            borderRadius: 999,
            color: OG_COLORS.ground,
            fontSize: 24,
            fontWeight: 500,
            padding: "8px 22px",
          }}
        >
          You asked, it shipped
        </span>
        <div
          style={{
            display: "flex",
            fontSize: feedback.length > 44 ? 58 : 72,
            fontWeight: 500,
            justifyContent: "center",
            letterSpacing: "-0.04em",
            lineHeight: 1.06,
            marginTop: 28,
            maxWidth: 940,
            textAlign: "center",
          }}
        >
          {truncate(feedback, 80)}
        </div>
        <span style={{ color: OG_COLORS.muted, fontSize: 26, marginTop: 22 }}>
          {source || "reflet.app"}
        </span>
      </div>
    ),
    crowd: ogCrowd({
      asker: { x: 600, y: 520 },
      askerInk: "told",
      clearing: { height: 760, left: 60, top: -345, width: 1080 },
      told: TOLD,
    }),
  });
}

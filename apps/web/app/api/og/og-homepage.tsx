import { ogCrowd } from "./og-crowd";
import { OgFrame, OgLockup } from "./og-frame";
import { ogImage } from "./og-image";
import { OG_COLORS } from "./og-theme";

/** The hero, as a link preview. */
export function renderHomepageOg() {
  return ogImage(
    <OgFrame
      crowd={ogCrowd({
        asker: { x: 600, y: 520 },
        askerInk: "asker",
        clearing: { height: 760, left: 60, top: -345, width: 1080 },
      })}
    >
      <div
        style={{
          alignItems: "center",
          display: "flex",
          flexDirection: "column",
          paddingTop: 54,
          width: "100%",
        }}
      >
        <OgLockup />
        <div
          style={{
            alignItems: "center",
            display: "flex",
            flexDirection: "column",
            fontSize: 92,
            fontWeight: 500,
            letterSpacing: "-0.045em",
            lineHeight: 1,
            marginTop: 34,
          }}
        >
          <span>A thousand users.</span>
          <span>One place to listen.</span>
        </div>
        <span style={{ color: OG_COLORS.prose, fontSize: 27, marginTop: 26 }}>
          Feedback, votes and a roadmap, right inside your app.
        </span>
      </div>
    </OgFrame>
  );
}

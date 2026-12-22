import { ogCrowd } from "./og-crowd";
import { OgFrame, OgLockup } from "./og-frame";
import { ogImage } from "./og-image";
import { OG_COLORS, shorten } from "./og-theme";

const LONG_TITLE = 40;
const VERY_LONG_TITLE = 60;

function titleSize(title: string) {
  if (title.length > VERY_LONG_TITLE) {
    return 58;
  }
  return title.length > LONG_TITLE ? 66 : 80;
}

/** Any other page: its title on the left, the crowd listening on the right. */
export function renderPageOg({
  description,
  title,
}: {
  description: string;
  title: string;
}) {
  return ogImage(
    <OgFrame
      crowd={ogCrowd({
        asker: { x: 1030, y: 190 },
        askerInk: "asker",
        clearing: { height: 1200, left: -900, top: -240, width: 1790 },
      })}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "58px 64px 60px",
          width: 880,
        }}
      >
        <OgLockup />
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <span
            style={{
              fontSize: titleSize(title),
              fontWeight: 500,
              letterSpacing: "-0.04em",
              lineHeight: 1.04,
              textWrap: "balance",
            }}
          >
            {shorten(title, 80)}
          </span>
          {description ? (
            <span
              style={{ color: OG_COLORS.muted, fontSize: 26, lineHeight: 1.45 }}
            >
              {shorten(description, 160)}
            </span>
          ) : null}
        </div>
      </div>
    </OgFrame>
  );
}

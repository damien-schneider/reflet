import {
  REFLET_RING,
  REFLET_SITE,
  REFLET_TILE,
  REFLET_WORD,
} from "@reflet/widget-core/icons/brand-paths";

export function RefletMarkIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      fill="currentColor"
      height={size}
      viewBox="96 96 320 320"
      width={size}
    >
      <path d={REFLET_RING} fillRule="evenodd" />
    </svg>
  );
}

/** Where the workspace has not turned it off. */
export function PoweredByReflet() {
  return (
    <a
      aria-label="Powered by Reflet"
      className="powered"
      href={REFLET_SITE}
      rel="noopener"
      target="_blank"
    >
      Powered by
      <svg aria-hidden="true" viewBox="0 0 512 512">
        <rect fill={REFLET_TILE.tile} height="512" rx="128" width="512" />
        <path d={REFLET_RING} fill={REFLET_TILE.mark} fillRule="evenodd" />
      </svg>
      <svg aria-hidden="true" fill="currentColor" viewBox="0 0 480 160">
        <path d={REFLET_WORD} />
      </svg>
    </a>
  );
}

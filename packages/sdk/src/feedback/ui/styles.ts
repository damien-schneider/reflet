import {
  BUTTONS_CSS,
  FIELDS_CSS,
  HOST_CSS,
  SIGNATURE_CSS,
} from "@reflet/widget-core/theme/base-css";
import { themeCss } from "@reflet/widget-core/theme/theme-css";
import { REFLET_Z_INDEX } from "../../z-index";
import { DEFAULT_WIDGET_OFFSET } from "../types";
import { ANNOTATOR_STYLES } from "./annotation/styles";
import { COMPOSER_STYLES } from "./composer/styles";
import { PANEL_STYLES } from "./panel/styles";
import { PICKER_STYLES } from "./picker/picker-styles";

const FONT_STACK =
  'var(--rf-font, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)';

/** Measures and motion of the SDK. Every color comes from the palette all widgets share. */
const HOST_STYLES = `
${HOST_CSS}
${themeCss({ theme: "light" })}
${themeCss({ selector: ':host([data-theme="dark"])', theme: "dark" })}
:host {
  pointer-events: auto !important;
  --rf-offset: ${DEFAULT_WIDGET_OFFSET}px;
  --rf-width: 372px;
  --rf-radius: 20px;
  --rf-radius-sm: 8px;
  --rf-round: 999px;
  --rf-image-edge: rgb(0 0 0 / 10%);
  --rf-swatch-base: #ffffff;
  --rf-spectrum: conic-gradient(#ff5757, #ffde59, #6bdb78, #4ac9fa, #8b5cf6, #ef73dc, #ff5757);
  --rf-shadow-low: 0 1px 2px rgb(31 29 20 / 12%), 0 4px 10px -4px rgb(31 29 20 / 20%);
  --rf-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
:host([data-theme="dark"]) {
  --rf-image-edge: rgb(255 255 255 / 10%);
  --rf-shadow-low: 0 1px 2px rgb(0 0 0 / 30%), 0 4px 10px -4px rgb(0 0 0 / 40%);
}
`;

const ELEMENT_STYLES = `
*, *::before, *::after { box-sizing: border-box; }
button, select, input, textarea { font: inherit; letter-spacing: inherit; color: inherit; touch-action: manipulation; }
button { margin: 0; cursor: pointer; border: 0; background: none; transition: scale 120ms var(--rf-ease); -webkit-tap-highlight-color: transparent; }
button:disabled, button[aria-disabled="true"] { cursor: default; opacity: .5; }
button:active:not(:disabled, [aria-disabled="true"], .button) { scale: .96; }
svg { flex-shrink: 0; }
summary { cursor: pointer; list-style: none; }
summary::-webkit-details-marker { display: none; }
:focus-visible { outline: 2px solid var(--rf-ring); outline-offset: 2px; }
.icon-btn, .tool {
  display: inline-flex; align-items: center; justify-content: center;
  width: 32px; height: 32px; flex: none; padding: 0; border-radius: var(--rf-radius-sm); color: var(--rf-muted);
  transition: background-color 140ms, color 140ms, scale 120ms var(--rf-ease);
}
@media (hover: hover) {
  .icon-btn:not(:disabled):hover, .tool:not(:disabled):hover { background: var(--rf-hover); color: var(--rf-ink); }
}
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.spinner { flex: none; width: 14px; height: 14px; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: rf-spin 700ms linear infinite; }
.hp { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
/** Anything that floats over the page: the panel, a popover, the devtools. */
.raised { position: relative; isolation: isolate; background: var(--rf-surface); box-shadow: var(--rf-shadow); }
@keyframes rf-spin { to { transform: rotate(360deg); } }
@keyframes rf-in { from { opacity: 0; transform: translateY(6px) scale(.98); } }
@keyframes rf-fade { from { opacity: 0; } }
`;

const ROOT_STYLES = `
.root {
  position: fixed;
  z-index: ${REFLET_Z_INDEX.widgetRoot};
  display: flex;
  align-items: flex-end;
  font: 14px/1.5 ${FONT_STACK};
  letter-spacing: -.005em;
  color: var(--rf-ink);
}
.root:has(.panel) { width: min(var(--rf-width), calc(var(--rf-viewport-width, 100vw) - 24px)); }
.root[data-position$="right"] { right: calc(var(--rf-viewport-right, 0px) + max(12px, min(var(--rf-offset), calc((var(--rf-viewport-width, 100vw) - var(--rf-width)) / 2)))); }
.root[data-position$="left"] { left: calc(var(--rf-viewport-left, 0px) + max(12px, min(var(--rf-offset), calc((var(--rf-viewport-width, 100vw) - var(--rf-width)) / 2)))); }
.root[data-position^="bottom"] { bottom: calc(var(--rf-viewport-bottom, 0px) + max(var(--rf-offset), env(safe-area-inset-bottom)) + var(--rf-stacked, 0px)); }
/** Above what other Reflet widgets keep in the same corner, and away while one of them is open. */
.root:has(.launcher) { --rf-stacked: var(--rf-lift, 0px); transition: bottom 200ms; }
:host([data-covered]) .launcher { visibility: hidden; }
@media (max-width: 480px) { :host([data-crowded]) .launcher { visibility: hidden; } }
.root[data-position^="top"] { top: calc(var(--rf-viewport-top, 0px) + max(var(--rf-offset), env(safe-area-inset-top))); align-items: flex-start; }
.root[data-position="bottom-right"] .panel { transform-origin: bottom right; }
.root[data-position="bottom-left"] .panel { transform-origin: bottom left; }
.root[data-position^="top"] .panel { transform-origin: top center; }
.root[data-editing="true"] { visibility: hidden; pointer-events: none; }
.launcher {
  display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px; border-radius: 22px;
  background: var(--rf-action); color: var(--rf-action-text); font-weight: 500;
  box-shadow: inset 0 0 0 1px var(--rf-edge), 0 1px 3px rgb(31 29 20 / 16%), 0 8px 24px rgb(31 29 20 / 16%);
  animation: rf-in 200ms var(--rf-ease);
  transition: transform 140ms, scale 120ms var(--rf-ease);
}
.launcher[data-shape="icon"] { justify-content: center; width: 44px; padding: 0; }
@media (hover: hover) { .launcher:hover { transform: translateY(-1px); } }
`;

const HALO_STYLES = `
.capture-halo { position: fixed; inset: 0; z-index: ${REFLET_Z_INDEX.captureHalo}; pointer-events: none; opacity: 0; transition: opacity 500ms var(--rf-ease); }
.capture-halo[data-active="true"] { opacity: 1; transition-duration: 140ms; }
.capture-halo::before { content: ""; position: absolute; inset: 0; box-shadow: inset 14px 0 36px -16px var(--rf-ochre), inset -14px 0 36px -16px var(--rf-ochre), inset 0 0 4px 1px color-mix(in srgb, var(--rf-ochre) 35%, transparent); }
.capture-halo::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, color-mix(in srgb, var(--rf-ochre) 16%, transparent), transparent 5%, transparent 95%, color-mix(in srgb, var(--rf-ochre) 16%, transparent)); }
`;

/** Goes last: a bigger target for a finger, and no zoom when a field gets the focus. */
const DEVICE_STYLES = `
@media (pointer: coarse) {
  .icon-btn, .tool { width: 44px; height: 44px; }
  .button { min-height: 44px; }
  .field { font-size: 16px; line-height: 22px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
  button:active:not(:disabled, [aria-disabled="true"]) { scale: 1; }
}
@media (forced-colors: active) {
  .raised, .launcher, .button, .field { border: 1px solid CanvasText; }
}
`;

export const WIDGET_STYLES = [
  HOST_STYLES,
  ELEMENT_STYLES,
  BUTTONS_CSS,
  FIELDS_CSS,
  SIGNATURE_CSS,
  ROOT_STYLES,
  HALO_STYLES,
  PANEL_STYLES,
  COMPOSER_STYLES,
  ANNOTATOR_STYLES,
  PICKER_STYLES,
  DEVICE_STYLES,
].join("");

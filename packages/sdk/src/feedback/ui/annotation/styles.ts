import { REFLET_Z_INDEX } from "../../../z-index";

export const ANNOTATOR_STYLES = `
.overlay { margin: 0; border: 0; padding: 0; width: 100vw; max-width: none; height: 100dvh; max-height: none; position: fixed; inset: 0; z-index: ${REFLET_Z_INDEX.annotatorOverlay}; display: flex; flex-direction: column; background: transparent; color: var(--rf-ink); font: inherit; }
.overlay h2, .overlay p { margin: 0; }
.editor-head { display: flex; flex: none; align-items: center; gap: 8px; padding: 14px 20px 0; transition: opacity 180ms var(--rf-ease); }
.editor-title { flex: 1; min-width: 0; margin-right: 8px; }
.editor-title h2 { color: var(--rf-title); font-size: 15px; font-weight: 600; line-height: 22px; letter-spacing: -.015em; }
.editor-title p { color: var(--rf-muted); font-size: 13px; line-height: 19px; }
.editor-head .button { gap: 6px; min-height: 32px; padding-block: 5px; padding-inline: 11px 13px; border-radius: 10px; font-size: 13px; }
.overlay > .error { padding: 8px 20px 0; }
.overlay::before { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; background: var(--rf-surface); animation: rf-editor-in 260ms var(--rf-ease); transition: opacity 260ms var(--rf-ease); }
.overlay::backdrop { background: transparent; }
@keyframes rf-editor-in { from { opacity: 0; } }
.editor { flex: 1; position: relative; display: flex; align-items: center; justify-content: center; padding: 20px; min-height: 0; container-type: size; }
.editor-image { width: min(100cqw, calc(100cqh * var(--rf-capture-ratio))); aspect-ratio: var(--rf-capture-ratio); flex: none; position: relative; }
.editor-visual { position: absolute; inset: 0; border-radius: 14px; box-shadow: var(--rf-shadow); transform-origin: top left; overflow: hidden; }
.editor-visual img, .editor-visual canvas { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: inherit; object-fit: cover; object-position: top center; outline: 1px solid var(--rf-line); outline-offset: -1px; }
.editor-visual canvas { cursor: crosshair; touch-action: none; }
.overlay[data-opening="true"] .editor { pointer-events: none; }
.overlay[data-closing="true"] { pointer-events: none; }
.overlay[data-closing="true"]::before { opacity: 0; }
.overlay[data-closing="true"] .editor-head { opacity: 0; }
.overlay[data-closing="true"] .toolbar, .overlay[data-closing="true"] .element-note { opacity: 0; transform: translateY(8px); }

.element-note { order: 1; display: flex; align-items: flex-start; gap: 10px; width: min(560px, calc(100vw - 32px)); margin: 0 auto 10px; padding: 10px 14px; border-radius: var(--rf-radius); transition: opacity 180ms var(--rf-ease), transform 180ms var(--rf-ease); }
.element-note svg { flex: none; margin-top: 4px; opacity: 0.7; }
.element-note textarea { flex: 1; min-width: 0; height: 42px; max-height: 96px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; resize: none; }
.element-note textarea:focus { outline: none; }
.element-note:focus-within { outline: 2px solid var(--rf-ring); outline-offset: 2px; }

.toolbar { order: 2; display: flex; flex: none; align-items: center; justify-content: center; gap: 4px; flex-wrap: wrap; width: fit-content; max-width: calc(100vw - 8px); margin: 0 auto max(16px, env(safe-area-inset-bottom)); padding: 6px; border-radius: 14px; transition: opacity 180ms var(--rf-ease), transform 180ms var(--rf-ease); }
.toolbar .group { display: flex; align-items: center; gap: 2px; min-width: 0; margin: 0; padding: 0; border: 0; }
.toolbar .tool { width: 30px; height: 30px; }
.toolbar .undo { margin-left: 8px; }
.toolbar .group + .group { margin-left: 4px; padding-left: 8px; border-left: 1px solid var(--rf-line); }
.tool[aria-pressed="true"], .tool[data-selected="true"] { background: var(--rf-selected); color: var(--rf-title); }
.swatch { display: grid; flex: none; place-items: center; width: 24px; height: 30px; padding: 0; border-radius: var(--rf-radius-sm); }
.swatch svg { box-sizing: content-box; padding: 2px; border-radius: 50%; border: 1.5px solid transparent; }
.swatch circle { stroke: color-mix(in srgb, var(--rf-ink) 30%, transparent); }
.swatch[aria-pressed="true"] svg { border-color: var(--rf-ink); }
.color-picker { position: relative; }
.color-picker summary { display: flex; justify-content: center; align-items: center; }
.color-preview { position: relative; width: 10px; height: 10px; border-radius: 50%; background: var(--annotation-color); }
.color-preview::before { content: ""; position: absolute; inset: -4px; border-radius: 50%; background: var(--rf-spectrum); mask: radial-gradient(closest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px)); }
.color-popover { --rf-color-width: 200px; position: absolute; bottom: calc(100% + 14px); left: clamp(calc(12px - var(--rf-color-anchor)), 0px, calc(100vw - var(--rf-color-anchor) - var(--rf-color-width) - 12px)); display: flex; align-items: center; gap: 6px; width: var(--rf-color-width); padding: 4px 4px 4px 14px; border-radius: var(--rf-round); animation: rf-in 180ms var(--rf-ease); }
.color-picker[data-placement="below"] .color-popover { top: calc(100% + 14px); bottom: auto; }
.color-slider { flex: 1; min-width: 0; }
.color-slider-control { display: flex; align-items: center; height: 40px; width: 100%; touch-action: none; user-select: none; cursor: pointer; }
.color-slider-track { height: 12px; width: 100%; border-radius: var(--rf-round); background: linear-gradient(to right, var(--rf-swatch-base), var(--annotation-base-color)); box-shadow: inset 0 0 0 1px var(--rf-line); }
.color-slider-thumb { width: 16px; height: 16px; border: 2px solid var(--rf-swatch-base); border-radius: 50%; background: var(--annotation-color); box-shadow: var(--rf-shadow-low); transition: scale 160ms var(--rf-ease); }
.color-slider-thumb[data-dragging] { scale: 1.12; }
.color-slider-thumb:has(:focus-visible) { outline: 2px solid var(--rf-ring); outline-offset: 3px; }
.color-spectrum { position: relative; display: flex; align-items: center; justify-content: center; flex: none; width: 40px; height: 40px; border-radius: 50%; cursor: pointer; }
.color-spectrum::before { content: ""; width: 16px; height: 16px; border-radius: 50%; background: var(--rf-spectrum); }
.color-spectrum:hover { background: var(--rf-pill); }
.color-spectrum button { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: inherit; }
.color-spectrum button:focus-visible { outline: 2px solid var(--rf-ring); outline-offset: 3px; }
.color-spectrum input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; pointer-events: none; }
.done-btn { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border-radius: var(--rf-radius-sm); background: var(--rf-action); color: var(--rf-action-text); }
.editor canvas[data-tool="text"] { cursor: text; }
.text-annotation-editor { position: fixed; z-index: 3; width: 240px; padding: 8px; border-radius: var(--rf-radius); }
.text-annotation-editor:focus-within { outline: 2px solid var(--rf-ring); outline-offset: 2px; }
.text-annotation-editor textarea { display: block; width: 100%; min-height: 64px; max-height: 112px; padding: 6px; border: 0; background: transparent; resize: vertical; font-size: 16px; line-height: 24px; }
.text-annotation-editor textarea:focus { outline: none; }
.text-annotation-actions { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
@media (max-width: 600px) {
  .editor-head { padding: 12px 12px 0; }
  .editor { padding: 12px; }
  .toolbar { flex-direction: column; }
  .toolbar .group { justify-content: center; }
  .toolbar .group + .group { margin-left: 0; padding-left: 0; border-left: 0; }
  .color-popover { bottom: calc(100% + 48px); }
}
@media (max-width: 359px) { .editor-head .button svg { display: none; } }
@media (pointer: coarse) {
  .editor-head .button { min-height: 44px; border-radius: 12px; }
  .toolbar { gap: 0; padding: 4px; border-radius: 18px; }
  .toolbar .group { gap: 0; }
  .toolbar .tool { width: 44px; height: 44px; }
  .toolbar .undo { margin-left: 0; }
  .swatch { width: 40px; height: 44px; }
  .swatch svg { width: 18px; height: 18px; }
  .done-btn { width: 44px; height: 44px; }
  .element-note textarea { height: 48px; }
  .color-popover { --rf-color-width: 232px; padding-left: 16px; }
  .color-slider-control, .color-spectrum { height: 44px; }
  .color-spectrum { width: 44px; }
  .color-slider-thumb, .color-spectrum::before { width: 18px; height: 18px; }
}
@media (max-width: 600px) and (pointer: coarse) { .color-popover { bottom: calc(100% + 60px); } }
`;

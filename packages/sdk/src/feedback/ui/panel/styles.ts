/** 12px of page stay visible around the panel, whatever the window. */
const PAGE_EDGE = 24;

export const PANEL_STYLES = `
.panel {
  display: flex; flex: 1; flex-direction: column; gap: 16px; min-width: 0;
  max-height: calc(var(--rf-viewport-height, 100dvh) - ${PAGE_EDGE}px);
  padding: 16px 16px 14px; border-radius: var(--rf-radius); outline: none;
  overflow-wrap: anywhere; animation: rf-in 200ms var(--rf-ease);
}
.panel h2, .panel h3, .panel p, .panel ul { margin: 0; padding: 0; }
.panel-head { position: relative; display: flex; flex: none; align-items: center; gap: 2px; min-height: 24px; }
.panel-head h2 { flex: 1; min-width: 0; overflow: hidden; color: var(--rf-title); font-size: 15px; font-weight: 600; line-height: 22px; letter-spacing: -.015em; text-overflow: ellipsis; white-space: nowrap; pointer-events: none; }
.panel-head .logo { width: 24px; height: 24px; margin-right: 8px; font-size: 12px; line-height: 24px; pointer-events: none; }
.panel-head .icon-btn { position: relative; margin: -4px 0; }
.panel-head .icon-btn:first-of-type:not(:last-of-type) { flex: none; }
.panel-head .icon-btn:last-child { margin-right: -6px; }
.panel-head .drag-handle + .icon-btn { margin-left: -6px; margin-right: 4px; }
.panel .drag-handle { position: absolute; inset: -12px -12px -8px; border-radius: 14px; cursor: grab; touch-action: none; }
.panel .drag-handle:active { cursor: grabbing; }
.panel .drag-handle:active { scale: 1; }
.panel .drag-handle:focus-visible { outline-offset: -3px; }
/** Only where there is something to grab it with, or on touch, where nothing else would say so. */
.panel .drag-handle::before { content: ""; position: absolute; top: 4px; left: 50%; width: 32px; height: 3px; margin-left: -16px; border-radius: 2px; background: var(--rf-line); opacity: 0; transition: opacity 140ms; }
.panel .drag-handle:hover::before, .panel .drag-handle:focus-visible::before { opacity: 1; }
.panel h3 { color: var(--rf-title); font-size: 15px; font-weight: 600; line-height: 22px; }
.moment { display: flex; flex-direction: column; align-items: center; padding: 18px 8px 10px; color: var(--rf-muted); font-size: 13px; line-height: 19px; text-align: center; }
.moment p { max-width: 280px; margin-top: 8px; text-wrap: pretty; }
.moment-mark { display: grid; place-items: center; width: 44px; height: 44px; margin-bottom: 8px; border-radius: 50%; background: var(--rf-olive); color: var(--rf-on-olive); animation: rf-in 260ms var(--rf-ease); }
.facts { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px !important; border-radius: 12px; background: var(--rf-well); color: var(--rf-muted); font-size: 12px; line-height: 18px; list-style: none; }
.facts li { display: flex; gap: 10px; }
.facts svg { width: 14px; height: 14px; margin-top: 2px; }
.email-step { display: flex; flex-direction: column; gap: 16px; color: var(--rf-muted); font-size: 13px; line-height: 19px; }
.email-field .label { color: var(--rf-ink); }
:where(.email-field) .field { color: var(--rf-ink); font-size: 13px; line-height: 20px; }
.email-field .error { margin-top: 6px; }
.stack { display: flex; flex: none; flex-direction: column; gap: 4px; }
.error { color: var(--rf-error); font-size: 13px; line-height: 19px; }
.root[data-settling="true"] { visibility: hidden; }
@media (pointer: coarse) {
  .panel .drag-handle::before { opacity: 1; }
  .panel-head .icon-btn { margin: -10px 0; }
}
`;

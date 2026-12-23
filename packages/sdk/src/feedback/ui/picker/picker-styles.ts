import { REFLET_Z_INDEX } from "../../../z-index";

const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

export const PICKER_STYLES = `
.picker { position: fixed; inset: 0; z-index: ${REFLET_Z_INDEX.elementPicker}; font-size: 13px; line-height: 19px; pointer-events: none; }
.picker-hint, .picker-note { pointer-events: auto; }
.picker-box, .selection-outline {
  position: fixed; top: 0; left: 0; pointer-events: none; border-radius: 6px;
  background: color-mix(in srgb, var(--rf-ochre) 8%, transparent);
  box-shadow: 0 0 0 2px var(--rf-ochre), 0 0 0 5px color-mix(in srgb, var(--rf-ochre) 16%, transparent);
}
.picker-box { will-change: translate; transition: translate 130ms var(--rf-ease); }
.picker-box[data-pinned="true"] { transition: none; }
.selection-outline { transition: opacity 160ms var(--rf-ease); }
.picker-label {
  position: fixed; top: 0; left: 0; pointer-events: none;
  display: inline-flex; align-items: center; gap: 6px;
  max-width: min(420px, 90vw); height: 28px; padding: 0 10px; border-radius: var(--rf-radius-sm);
  background: var(--rf-action); color: var(--rf-action-text); box-shadow: var(--rf-shadow-low);
  font-size: 12px; font-weight: 500; white-space: nowrap; overflow: hidden;
  will-change: translate; transition: translate 130ms var(--rf-ease);
}
.picker-label svg, .picker-note-target svg { width: 14px; height: 14px; }
.picker-label strong, .picker-note-target strong { flex: 0 1 auto; min-width: 0; overflow: hidden; font-weight: 500; text-overflow: ellipsis; }
.picker-label :is(code, span), .picker-note-target :is(code, span) { flex: 0 2 auto; min-width: 0; overflow: hidden; opacity: .72; text-overflow: ellipsis; }
.picker-label code, .picker-note-target code { font: 11px/16px ${MONO}; }
.picker-hint {
  position: fixed; left: 50%; bottom: calc(24px + env(safe-area-inset-bottom)); transform: translateX(-50%);
  display: flex; align-items: center; gap: 12px; max-width: calc(100vw - 24px); padding: 6px 6px 6px 14px;
  border-radius: 16px; background: var(--rf-surface); box-shadow: var(--rf-shadow); color: var(--rf-ink);
  animation: rf-fade 200ms var(--rf-ease);
}
.picker-hint .button { min-height: 32px; padding-block: 5px; border-radius: 10px; }
.picker-instruction { display: flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.picker-hint kbd { padding: 0 6px; border-radius: 5px; background: var(--rf-well); color: var(--rf-muted); font: inherit; font-size: 12px; line-height: 20px; }
.picker-note { position: fixed; display: flex; flex-direction: column; gap: 10px; width: 340px; max-width: calc(100vw - 24px); padding: 12px; border-radius: 16px; animation: rf-in 160ms var(--rf-ease); }
.picker-note-target { display: flex; align-items: center; gap: 6px; margin: 0; color: var(--rf-ink); font-size: 12px; line-height: 18px; white-space: nowrap; }
.picker-note-target svg { color: var(--rf-ochre); }
.picker-note-target :is(code, span) { color: var(--rf-muted); opacity: 1; }
:where(.picker-note) .field { min-height: 60px; max-height: min(160px, 30dvh); padding: 8px 12px; font-size: 13px; line-height: 19px; }
@supports (field-sizing: content) { .picker-note .field { field-sizing: content; } }
.picker-note-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.picker-note .button { gap: 6px; min-height: 32px; padding: 5px 12px; border-radius: 10px; font-size: 13px; }
.picker-note .button.quiet { padding-inline: 8px; }
.pick-action { margin-left: auto; }
@media (pointer: coarse) {
  .picker-hint kbd { display: none; }
  .picker-hint .button, .picker-note .button { min-height: 44px; padding-inline: 16px; }
}
`;

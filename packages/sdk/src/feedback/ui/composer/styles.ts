export const COMPOSER_STYLES = `
.composer { display: flex; flex: 0 1 auto; flex-direction: column; gap: 16px; min-height: 0; }
.composer > * { flex: none; }
.message { flex: 0 1 auto !important; height: 96px; min-height: 60px; max-height: min(220px, 34dvh); padding: 10px 12px; font-size: 13px; line-height: 19px; overflow-y: auto; }
@supports (field-sizing: content) { .message { height: auto; min-height: 96px; field-sizing: content; } }
.composer-actions { position: relative; display: flex; align-items: flex-start; justify-content: flex-end; margin: -8px -8px -8px -6px; }
.add-actions { display: flex; flex: 1; flex-wrap: wrap; gap: 0 6px; min-width: 0; }
.add-action { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 6px; border-radius: var(--rf-radius-sm); color: var(--rf-ink); font-size: 13px; line-height: 20px; white-space: nowrap; transition: background-color 140ms, scale 120ms var(--rf-ease); }
.add-action svg { color: var(--rf-muted); }
@media (hover: hover) { .add-action:not(:disabled):hover { background: var(--rf-hover); } }
.composer-options { position: relative; flex: none; }
.composer-options summary { height: 28px; }
.options-popover { position: absolute; z-index: 2; right: 0; bottom: calc(100% + 8px); display: flex; flex-direction: column; width: min(260px, calc(100vw - 48px)); max-height: calc(50dvh - 24px); overflow-y: auto; padding: 6px; border-radius: 14px; animation: rf-in 160ms var(--rf-ease); }
.composer-options[data-placement="below"] .options-popover { top: calc(100% + 8px); bottom: auto; }
.options-popover .email-field { margin: 6px 8px 10px; }
.menu-item { min-height: 32px; padding: 0 8px; border-radius: var(--rf-radius-sm); color: var(--rf-ink); font-size: 13px; text-align: left; }
@media (hover: hover) { .menu-item:not(:disabled):hover { background: var(--rf-hover); } }
.version-info { margin-top: 6px; padding: 8px 8px 4px; border-top: 1px solid var(--rf-line); color: var(--rf-muted); font-size: 12px; text-decoration: none; }
.version-info:hover { color: var(--rf-ink); }

.composer > .attachments { flex: 0 1 auto; }
.attachments { position: relative; display: flex; flex-direction: column; min-height: 72px; max-height: 232px; margin: -4px; }
.attachment-list { flex: 1; min-height: 0; padding: 4px; overscroll-behavior-y: contain; --rf-fade-start: 0px; --rf-fade-end: 0px; mask-image: linear-gradient(to bottom, transparent, black var(--rf-fade-start), black calc(100% - var(--rf-fade-end)), transparent); }
.attachment-list[data-overflow-y-start] { --rf-fade-start: min(20px, var(--scroll-area-overflow-y-start)); }
.attachment-list[data-overflow-y-end] { --rf-fade-end: min(20px, var(--scroll-area-overflow-y-end)); }
.attachment-list-content { display: flex; flex-direction: column; gap: 8px; min-width: 0 !important; }
.attachment-scrollbar { width: 4px; margin: 6px 0; opacity: 0; transition: opacity 150ms var(--rf-ease); }
.attachment-scrollbar[data-hovering], .attachment-scrollbar[data-scrolling] { opacity: 1; }
.attachment-scroll-thumb { border-radius: 2px; background: var(--rf-faint); }
.screenshot-attachment { display: flex; flex: none; align-items: center; gap: 12px; min-width: 0; margin: 0; padding: 8px; border: 0; border-radius: 12px; background: var(--rf-well); animation: rf-in 200ms var(--rf-ease); }
.screenshot-preview, .attachment-skeleton { position: relative; flex: none; width: 88px; height: 56px; padding: 0; border-radius: 6px; overflow: hidden; background: var(--rf-surface); }
.screenshot-preview { box-shadow: 0 0 0 1px var(--rf-line); }
.screenshot-preview:disabled { opacity: 1; }
.screenshot-preview img, .screenshot-preview canvas { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top center; }
.screenshot-preview canvas { position: absolute; inset: 0; pointer-events: none; }
.attachment-skeleton { display: grid; place-items: center; color: var(--rf-faint); }
.attachment-skeleton::after { content: ""; position: absolute; inset: 0; background: var(--rf-well); animation: rf-fade 800ms alternate infinite; }
.attachment-text { display: flex; flex: 1; flex-direction: column; align-items: flex-start; min-width: 0; font-size: 13px; line-height: 19px; }
.attachment-text > * { max-width: 100%; }
.attachment-title { display: flex; align-items: flex-start; gap: 6px; color: var(--rf-ink); font-weight: 500; }
.attachment-name { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
.attachment-note { padding: 0; color: var(--rf-muted); font-size: 12px; line-height: 18px; }
.annotate-action { text-decoration: underline; text-decoration-color: var(--rf-line); text-underline-offset: 3px; }
@media (hover: hover) { .annotate-action:not(:disabled):hover { color: var(--rf-ink); text-decoration-color: currentColor; } }
.selection-badge { display: flex; align-items: center; height: 19px; color: var(--rf-ochre); }
.screenshot-attachment .icon-btn { margin-left: -4px; }
.pending-notice { display: flex; gap: 12px; padding: 12px 14px; border-radius: 12px; background: var(--rf-well); color: var(--rf-ink); font-size: 13px; line-height: 19px; }
.pending-notice svg { margin-top: 2px; color: var(--rf-ochre); }
@media (pointer: coarse) {
  .composer-actions { margin-block: -12px; }
  .add-action, .menu-item { min-height: 44px; }
  .add-actions { gap: 0; }
  .composer-options summary { width: 40px; height: 44px; }
  .annotate-action { position: relative; }
  .annotate-action::after { content: ""; position: absolute; inset: -14px -12px -12px; }
}
@media (min-width: 342px) and (max-width: 389px) {
  .add-action { padding: 0 4px; }
  .add-action svg { display: none; }
}
`;

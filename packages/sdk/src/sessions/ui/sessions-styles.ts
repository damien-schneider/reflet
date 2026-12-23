import { REFLET_Z_INDEX } from "../../z-index";
import { INTENTION_STYLES } from "./intention-styles";
import { REPORT_STYLES } from "./review/screens/report-styles";

const MONO_FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const RECORDING_STYLES = `
.dt-rec-dock {
  position: fixed; z-index: ${REFLET_Z_INDEX.devtoolsBar}; inset-inline: 0; margin-inline: auto;
  bottom: calc(var(--rf-viewport-bottom, 0px) + env(safe-area-inset-bottom) + 16px);
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  width: fit-content; max-width: calc(100vw - 24px); pointer-events: none;
}
.dt-rec-dock > * { pointer-events: auto; }
.dt-rec {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px;
  max-width: 100%; padding: 6px 6px 6px 12px; border-radius: var(--dt-radius-surface);
  animation: dt-rec-in 240ms var(--rf-ease);
}
.dt-rec-live {
  display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
  width: min(640px, calc(100vw - 24px)); padding: 10px 12px; border-radius: var(--dt-radius-surface);
  font-size: 13px; line-height: 1.4; animation: dt-rec-in 240ms var(--rf-ease);
}
.dt-rec-live > .dt-actions { grid-column: 1 / -1; }
.dt-rec-live-column { display: flex; flex-direction: column; min-width: 0; }
.dt-rec-live-list {
  display: flex; flex-direction: column-reverse; gap: 6px; max-height: 140px; margin: -12px 0 0; padding: 12px 0 0;
  overflow-y: auto; overscroll-behavior: contain; list-style: none;
  mask-image: linear-gradient(to bottom, transparent, #000 12px);
}
.dt-rec-live-list li { display: flex; gap: 8px; overflow-wrap: anywhere; animation: dt-rec-in 240ms var(--rf-ease); }
.dt-rec-live-list .dt-meta { flex: none; font-variant-numeric: tabular-nums; line-height: inherit; }
.dt-rec-live-number {
  display: inline-flex; flex: none; align-items: center; justify-content: center; width: 18px; height: 18px;
  border-radius: 50%; background: var(--rf-ochre); color: var(--rf-on-olive); font-size: 11px; font-weight: 600;
}
@media (max-width: 560px) { .dt-rec-live { grid-template-columns: 1fr; } }
@keyframes dt-rec-in { from { transform: translateY(8px); opacity: 0; } }
.dt-rec-dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--rf-error); }
.dt-rec[data-phase="recording"] .dt-rec-dot { animation: dt-rec-pulse 1.6s ease-in-out infinite; }
.dt-rec[data-phase="paused"] .dt-rec-dot, .dt-rec[data-phase="finishing"] .dt-rec-dot { background: var(--rf-muted); }
@keyframes dt-rec-pulse { 50% { opacity: .35; } }
.dt-rec-meter { display: inline-flex; align-items: center; gap: 2px; height: 16px; }
.dt-rec-meter span {
  width: 3px; height: 100%; border-radius: 2px; background: var(--rf-muted);
  scale: 1 calc(.2 + var(--dt-level, 0) * .8); transition: scale 90ms linear;
}
.dt-rec-meter span:nth-child(2) { scale: 1 calc(.2 + var(--dt-level, 0)); }
.dt-rec-time { font-variant-numeric: tabular-nums; font-weight: 600; min-width: 5ch; }
.dt-rec-status { color: var(--rf-muted); font-size: 12px; overflow-wrap: anywhere; }
.dt-rec-status:empty { display: none; }
.dt-rec-note { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; flex: 1 1 100%; contain: inline-size; font-size: 12px; color: var(--rf-muted); }
dialog.dt-rec-note { position: static; max-width: none; margin: 0; padding: 0; overflow: visible; border: 0; background: none; }
.dt-rec-note .dt-field { flex: 1; min-width: 0; padding: 4px 8px; }
`;

const LIST_STYLES = `
.dt-ses-subhead, .dt-ses-label { margin: 0 0 4px; font-size: 12px; font-weight: 600; color: var(--rf-ink); }
.dt-ses-label { font-size: 11px; color: var(--rf-muted); }
.dt-ses-list { margin: 0; padding-left: 18px; overflow-wrap: anywhere; }
.dt-ses-list li + li { margin-top: 3px; }
.dt-ses-link { align-self: flex-start; padding: 0; color: var(--rf-ink); font-size: 12px; text-align: left; text-decoration: underline; text-decoration-color: var(--rf-line); text-underline-offset: 3px; }
.dt-ses-link:hover { text-decoration-color: currentColor; }
.dt-ses-problem, .dt-ses-banner, .dt-ses-form, .dt-ses-head, .dt-ses-handoff { display: flex; flex-direction: column; gap: 6px; }
.dt-ses-banner { padding: 8px 10px; border-radius: var(--dt-radius-card); background: color-mix(in srgb, var(--rf-ochre) 10%, transparent); }
.dt-ses-banner p { margin: 0; overflow-wrap: anywhere; }
.dt-ses-progress:empty { display: none; }
.dt-ses-progress[data-fills-panel="true"] { align-self: center; width: min(100%, 280px); margin: auto; padding: 24px 0; }
.dt-sheet-body:has(.dt-ses-progress[data-fills-panel="true"]) > .dt-sheet-foot { margin-top: 0; }
.dt-ses-steps { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; color: var(--rf-muted); font-size: 13px; }
.dt-ses-steps li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }
.dt-ses-steps li > span:first-child { flex: 1 1 0; min-width: 0; overflow-wrap: anywhere; }
.dt-ses-steps li::before { content: ""; flex: none; box-sizing: border-box; width: 10px; height: 10px; border: 1.5px solid currentColor; border-radius: 50%; }
.dt-ses-steps li[data-state="done"]::before { border-color: var(--rf-olive); background: var(--rf-olive); }
.dt-ses-steps li[data-state="active"] { color: var(--rf-ink); }
.dt-ses-steps li[data-state="active"]::before { border-color: var(--rf-ochre); border-right-color: transparent; animation: dt-step-spin 800ms linear infinite; }
.dt-ses-steps li[data-state="failed"] { color: var(--rf-error); }
.dt-ses-steps li[data-state="failed"]::before { background: currentColor; }
.dt-ses-bar { position: relative; flex: 1 1 100%; height: 4px; margin-left: 18px; overflow: hidden; border-radius: var(--rf-round); background: var(--rf-pill); }
.dt-ses-bar > span { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: var(--rf-ochre); transition: width 300ms var(--rf-ease); }
.dt-ses-bar > span[data-indeterminate="true"] { width: 35%; animation: dt-bar-slide 1.3s ease-in-out infinite; }
@keyframes dt-step-spin { to { rotate: 360deg; } }
@keyframes dt-bar-slide { from { translate: -100% 0; } to { translate: 300% 0; } }
@media (prefers-reduced-motion: reduce) {
  .dt-ses-steps li::before { animation: none; }
  .dt-ses-bar > span[data-indeterminate="true"] { width: 100%; opacity: .4; animation: none; }
}
.dt-ses-seg:has(> .dt-open) { cursor: pointer; }
.dt-ses-seg:has(> .dt-open) > .dt-ses-seg-body { position: relative; z-index: 1; }
@media (hover: none) { .dt-ses-seg:has(> .dt-hover-actions) { padding-right: 40px; } }
.dt-ses-rows { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; }
.dt-ses-row {
  display: flex; flex-direction: column; align-items: flex-start; gap: 2px; width: 100%;
  padding: 8px 10px; border-radius: var(--dt-radius-card); background: var(--rf-well); text-align: left;
}
button.dt-ses-row:hover { background: var(--rf-pill); }
.dt-ses-row .dt-card-title { max-width: 100%; }
`;

const REVIEW_STYLES = `
.dt-ses-title { flex: 1; min-width: 0; margin: 0; font-size: 15px; font-weight: 600; overflow-wrap: anywhere; }
.dt-ses-head > .dt-card-head { gap: 10px; }
.dt-ses-head .dt-ses-title { flex: 0 1 auto; overflow: hidden; font-size: 14px; text-overflow: ellipsis; white-space: nowrap; }
.dt-ses-head .dt-menu > .icon-btn { width: 30px; height: 30px; }
.dt-ses-facts { display: flex; flex: 1 0 auto; align-items: center; gap: 10px; margin: 0; color: var(--rf-muted); font-size: 12px; white-space: nowrap; }
.dt-ses-facts > span { display: inline-flex; align-items: center; gap: 4px; }
.dt-ses-facts svg { width: 13px; height: 13px; }
.dt-ses-foot { flex-wrap: nowrap; }
.dt-ses-foot > .dt-btn { flex: 1 1 0; justify-content: center; height: 32px; }
.dt-btn[data-icon-only] { justify-content: center; width: 28px; padding: 0; }
.dt-btn[aria-pressed="true"] { background: color-mix(in srgb, var(--rf-ink) 16%, transparent); }
.dt-btn[data-variant="primary"][aria-pressed="true"] { background: var(--rf-olive); color: var(--rf-on-olive); }
.dt-ses-field { display: flex; flex-direction: column; gap: 3px; font-size: 12px; color: var(--rf-muted); }
.dt-ses-need {
  margin: 0; font-weight: 600; overflow-wrap: anywhere; text-wrap: pretty;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
}
.dt-ses-need[data-expanded="true"] { display: block; }
.dt-card[data-decision="dismissed"] .dt-ses-need { color: var(--rf-muted); text-decoration: line-through; }
.dt-ses-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.dt-ses-chips:empty { display: none; }
.dt-ses-decisions { margin-top: 6px; }
.dt-ses-details { display: flex; flex-direction: column; gap: 8px; }
.dt-ses-details[hidden] { display: none; }
.dt-ses-details section { display: flex; flex-direction: column; gap: 2px; }
.dt-ses-quote { padding: 2px 0; font-size: 12px; text-align: left; overflow-wrap: anywhere; }
.dt-ses-quote:hover { text-decoration: underline; text-underline-offset: 3px; }
.dt-ses-time { flex: none; align-self: flex-start; color: var(--rf-muted); font: 12px ${MONO_FONT}; font-variant-numeric: tabular-nums; }
.dt-ses-verify { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 8px 0 0; border: 0; border-top: 1px solid var(--rf-line); }
.dt-ses-timeline { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
.dt-ses-seg { display: flex; align-items: baseline; gap: 8px; padding: 6px 8px; border-radius: var(--dt-radius-field); }
.dt-ses-seg > .dt-ses-time { align-self: baseline; }
.dt-ses-seg[data-kind="note"] { padding-block: 2px; }
.dt-ses-seg-body { display: flex; flex: 1; flex-direction: column; gap: 4px; min-width: 0; }
.dt-ses-speaker { color: var(--rf-muted); font-size: 12px; font-weight: 600; }
`;

const EVIDENCE_STYLES = `
.dt-ses-thumbs { display: flex; flex-wrap: wrap; gap: 6px; }
.dt-ses-shot { position: relative; display: inline-block; max-width: 100%; line-height: 0; }
.dt-ses-shot img { display: block; width: auto; max-width: 100%; height: auto; max-height: 132px; border-radius: var(--dt-radius-field); outline: 1px solid var(--rf-image-edge); outline-offset: -1px; }
.dt-ses-shot[data-large="true"] img { max-height: none; }
.dt-ses-shot-mark { position: absolute; border: 2px solid var(--rf-ochre); border-radius: var(--dt-radius-tiny); pointer-events: none; }
.dt-ses-shot-face { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; width: 100%; }
.dt-ses-caption { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; min-width: 0; color: var(--rf-muted); font-size: 12px; line-height: 1.4; overflow-wrap: anywhere; }
.dt-ses-caption-time { display: inline-flex; align-items: center; gap: 4px; color: var(--rf-ink); font-weight: 500; font-variant-numeric: tabular-nums; }
.dt-ses-caption-time svg { width: 12px; height: 12px; color: var(--rf-muted); }
.dt-ses-page { padding: 0 4px; border-radius: 4px; background: var(--rf-pill); font: 11px/1.4 ${MONO_FONT}; }
.dt-ses-source-btn {
  display: flex; flex-direction: column; gap: 2px; margin: 0 -8px; padding: 6px 8px; border-radius: var(--dt-radius-field);
  text-align: left; transition: background-color 120ms var(--rf-ease);
}
.dt-ses-source-btn:hover { background: var(--rf-pill); }
.dt-ses-start { display: flex; flex-direction: column; gap: 8px; }
.dt-ses-pitch { margin: 0; text-wrap: pretty; }
.dt-ses-brief-entry > summary { display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border-radius: var(--dt-radius-card); background: var(--rf-well); cursor: pointer; list-style: none; }
.dt-ses-brief-entry > summary::-webkit-details-marker { display: none; }
.dt-ses-brief-entry > summary:hover { background: var(--rf-pill); }
.dt-ses-brief-entry[open] > summary { margin-bottom: 6px; }
.dt-ses-check { display: flex; align-items: flex-start; gap: 6px; overflow-wrap: anywhere; }
.dt-ses-check input { flex: none; margin-top: 3px; accent-color: var(--rf-ochre); }
.dt-ses-choices { margin: 0; padding: 0; border: 0; }
.dt-ses-choices .dt-ses-list { padding-left: 0; list-style: none; }
.dt-ses-brief {
  max-height: 50vh; overflow: auto; margin: 0; padding: 10px; border-radius: var(--dt-radius-card);
  background: var(--rf-well); font: 12px/1.55 ${MONO_FONT}; white-space: pre-wrap; overflow-wrap: anywhere;
}
`;

const TEAM_STYLES = `
.dt-team-anchor {
  --dt-edge-gap: calc(max(var(--rf-offset), 12px) + 48px);
  position: fixed; z-index: ${REFLET_Z_INDEX.devtoolsBar}; width: min(300px, calc(100vw - 24px));
}
.dt-team-anchor[data-side="left"] { left: calc(var(--rf-viewport-left, 0px) + max(12px, var(--rf-offset))); }
.dt-team-anchor[data-side="right"] { right: calc(var(--rf-viewport-right, 0px) + max(12px, var(--rf-offset))); }
.dt-team-anchor[data-edge="bottom"] { bottom: calc(var(--rf-viewport-bottom, 0px) + env(safe-area-inset-bottom) + var(--dt-edge-gap)); }
.dt-team-anchor[data-edge="top"] { top: calc(var(--rf-viewport-top, 0px) + env(safe-area-inset-top) + var(--dt-edge-gap)); }
.dt-team-card { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: var(--dt-radius-surface); animation: dt-popover-in 200ms var(--rf-ease); }
.dt-bar > .dt-btn { margin-inline: 2px 4px; }
`;

export const SESSIONS_STYLES = `${RECORDING_STYLES}${LIST_STYLES}${REVIEW_STYLES}${EVIDENCE_STYLES}${TEAM_STYLES}${INTENTION_STYLES}${REPORT_STYLES}`;

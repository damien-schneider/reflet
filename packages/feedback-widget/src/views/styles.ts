import { LIFT_CSS } from "@reflet/widget-core/icons/lift";
import { RELEASE_CSS } from "@reflet/widget-core/release/release";
import { LAUNCHER_CSS } from "@reflet/widget-core/theme/base-css";

const FRAME = `
.back{margin:0 -6px 0 -8px}
.view{min-height:120px}
.cut{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tabs{display:flex;flex:none;gap:2px;margin:-4px 0}
.tab{position:relative;min-height:32px;padding:0 10px;border-radius:9px;color:var(--rf-muted);font-size:13px;font-weight:500}
.tab[aria-current]{background:var(--rf-pill);color:var(--rf-ink)}
.unread::before{content:"";display:inline-block;width:6px;height:6px;margin-left:6px;border-radius:50%;background:var(--rf-olive);vertical-align:2px}
.notice{display:flex;flex:none;align-items:center;justify-content:space-between;gap:12px;font-size:13px;line-height:20px}
.notice[role=alert]{color:var(--rf-error)}
.notice .text-button{flex:none}`;

const LIST = `
.tools{display:flex;align-items:center;gap:8px;min-height:32px;padding-left:4px}
.tools-icon{color:var(--rf-muted);font-size:16px}
.tools>.icon-button{margin-left:auto}
.sort{position:relative;display:flex;align-items:center;font-size:13px;font-weight:500}
.sort select{padding:6px 22px 6px 0;border:0;border-radius:6px;background:none;-webkit-appearance:none;appearance:none;cursor:pointer;field-sizing:content}
.sort option{background:var(--rf-surface);color:var(--rf-ink)}
.sort svg{position:absolute;right:4px;color:var(--rf-muted);font-size:12px;pointer-events:none}
.search{flex:1;min-width:0;height:32px;padding:0;border:0;background:none;font-size:14px;-webkit-appearance:none;appearance:none}
.search:focus-visible{outline:none}
.search::placeholder{color:var(--rf-muted)}
.search::-webkit-search-cancel-button{display:none}
.tools:has(.search:focus-visible){border-radius:10px;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--rf-ring) 62%,transparent)}
.ideas{transition:opacity .14s}
.refreshing{opacity:.5}
.idea{display:flex;align-items:center;gap:6px;min-height:74px}
.idea+.idea{border-top:1px solid var(--rf-line)}
.idea-open{display:flex;flex:1;align-items:center;gap:12px;min-width:0;padding:10px 4px 10px 6px;border-radius:12px}
.idea-main{display:block;flex:1;min-width:0}
.idea-title{display:-webkit-box;overflow:hidden;font-size:15px;font-weight:500;line-height:22px;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.idea-meta{display:flex;align-items:center;gap:7px;margin-top:3px;color:var(--rf-muted);font-size:13px;line-height:20px;white-space:nowrap}
.idea-comments{display:flex;flex:none;align-items:center;gap:6px;color:var(--rf-muted);font-variant-numeric:tabular-nums}
.idea-comments svg{font-size:16px}
.stage{display:inline-flex;align-items:center;gap:6px;font-size:13px;line-height:20px}
.stage svg{font-size:15px}
.idea-meta .stage{margin-left:3px;font-size:12px}
.vote{display:flex;flex:none;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:44px;min-height:56px;border-radius:12px;color:var(--rf-muted);transition:background-color .14s,color .14s}
.vote span{color:var(--rf-ink);font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;line-height:20px}
.vote[aria-pressed=true]{background:var(--rf-pill);color:var(--rf-ink)}
.vote-bone{width:28px;height:36px;margin:0 8px}
@media (hover:hover){.idea-open:hover,.lane-item:hover,.similar-idea:hover,button.vote:hover{background:var(--rf-hover)}button.vote[aria-pressed=true]:hover{background:var(--rf-selected)}}`;

const IDEA = `
.idea-page{display:flex;flex-direction:column;gap:16px;padding:2px 0}
.idea-head{display:flex;align-items:flex-start;gap:14px}
.idea-head .stage{margin-top:4px;font-size:14px}
.idea-head .vote:not([aria-pressed=true]){box-shadow:inset 0 0 0 1px var(--rf-line)}
.idea-heading{color:var(--rf-title);font-size:17px;font-weight:600;line-height:24px;letter-spacing:-.02em}
.idea-text,.reply-text{white-space:pre-line;color:var(--rf-body);font-size:15px;line-height:22px}
.voted{display:flex;align-items:center;gap:8px}
.voted svg{color:var(--rf-muted);font-size:16px}
.voted .text-button{margin-left:auto;font-size:14px}
.replies{display:grid;gap:16px}
.reply{display:flex;gap:8px}
.answer{margin-left:34px}
.reply-main{flex:1;min-width:0}
.reply-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;margin:2px 0 4px;font-size:15px;line-height:22px}
.reply-head strong{font-weight:500}
.team{color:var(--rf-olive-text);font-size:13px}
.idea-page .error{margin-top:6px}`;

const COMPOSE = `
.form{display:flex;flex-direction:column;gap:16px;padding:2px 0}
.form .error{margin-top:6px}
.similar{display:grid;gap:4px}
.similar-idea{display:flex;align-items:center;gap:12px;width:100%;border-radius:12px}
.similar-action{display:block;font-weight:500;line-height:20px}
.details{position:relative}
.details .field{min-height:96px;padding-right:44px}
.attach{position:absolute;top:6px;right:6px;cursor:pointer}
.attach:focus-within{outline:2px solid var(--rf-ring)}
.files{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;margin-top:8px}
.file{display:flex;align-items:center;gap:8px;padding:2px 2px 2px 14px;border-radius:10px;background:var(--rf-well);font-size:13px}
.file .icon-button{margin-left:auto;font-size:14px}
.sent{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 0 0;text-align:center}
.sent-mark{display:grid;place-items:center;width:44px;height:44px;margin-bottom:8px;border-radius:50%;background:var(--rf-olive);color:var(--rf-on-olive);font-size:22px}
.sent-title{color:var(--rf-title);font-size:20px;font-weight:600;line-height:28px;letter-spacing:-.02em}
.sent-text{max-width:300px;margin:4px auto 16px;color:var(--rf-muted);line-height:21px;text-wrap:balance}
.pending{display:flex;align-items:center;gap:8px;width:100%;margin-bottom:8px;font-size:13px;line-height:20px;text-align:left}
.pending svg{color:var(--rf-ochre);font-size:18px}
.pending .text-button{margin-left:auto}`;

const ROADMAP = `
.lanes{display:grid;gap:20px;padding-left:4px}
.lane-title{display:flex;align-items:center;gap:8px;margin-bottom:6px;font-weight:600}
.lane-title svg{font-size:16px}
.lane-title .note{font-weight:400}
.lane-item{display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%;min-height:40px;padding:0 8px;margin:0 -8px 0 0;border-radius:10px;font-size:15px}
.lane-item .note{flex:none}
.lane li{margin-left:-8px}`;

/** Fingers need room, and iOS zooms into any field with smaller letters. */
const TOUCH = `
@media (pointer:coarse){.tab{min-height:40px}.lane-item{min-height:44px}.search{font-size:16px}.tools{min-height:44px}.sort select{min-height:44px}}`;

export const BOARD_CSS =
  LAUNCHER_CSS +
  LIFT_CSS +
  RELEASE_CSS +
  FRAME +
  LIST +
  IDEA +
  COMPOSE +
  ROADMAP +
  TOUCH;

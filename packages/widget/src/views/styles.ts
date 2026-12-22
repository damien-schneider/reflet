import { COUNT_CSS, LAUNCHER_CSS } from "@reflet/widget-core/theme/base-css";

const HEAD = `
.team{display:flex;flex:none;align-items:center;gap:12px;margin-top:-4px;padding:0 4px}
.faces{display:flex}
.faces .avatar{box-shadow:0 0 0 2px var(--rf-surface)}
.faces .avatar+.avatar{margin-left:-6px}`;

const THREAD = `
.chat-scroll{display:flex;flex-direction:column;gap:16px;padding-bottom:4px}
.thread{display:flex;flex-direction:column;gap:8px;margin-top:auto;padding:4px 0 0}
.thread li,.said{display:flex;min-width:0}
.thread li:not(.again)+li:not(.own,.again),.own+.theirs,.theirs+.own{margin-top:8px}
.own{flex-direction:column;align-items:flex-end;gap:4px;padding-left:48px}
.theirs{gap:10px;padding-right:32px}
.again{padding-left:38px}
.said{flex-direction:column;align-items:flex-start;gap:4px}
.bubble,.greeting{white-space:pre-line;color:var(--rf-ink);font-size:15px;line-height:22px}
.own .bubble{padding:10px 16px;border-radius:16px;background:var(--rf-well)}
.greeting{gap:0;padding-top:3px}
.who{display:flex;align-items:baseline;gap:8px;padding-top:4px;line-height:20px}
.who strong,.greeting strong{font-weight:500}
.day{justify-content:center;margin:8px 0}
.thread .error .text-button{text-decoration:underline;text-underline-offset:3px}
.own>a,.said>a{display:block;max-width:100%;color:inherit}
.picture{max-width:100%;max-height:200px;border-radius:14px;background:var(--rf-well)}
.file{display:flex;align-items:center;gap:8px;max-width:100%;padding:8px 14px;border-radius:12px;background:var(--rf-well);font-size:13px;line-height:20px}
.file svg{color:var(--rf-muted);font-size:16px}
.cut{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`;

const WRITE = `
.email{flex:none}
.email .label{margin:0}
.email .composer{margin-top:10px;background:var(--rf-surface)}
.email .error{margin-top:6px}
.email .text-button{color:var(--rf-ink)}
.write{display:flex;flex:none;flex-direction:column;gap:8px}
.files{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;max-height:120px;overflow-y:auto}
.files .file{padding:2px 2px 2px 14px;border-radius:10px}
.files .icon-button{margin-left:auto;font-size:14px}
.attach{cursor:pointer}
.attach:focus-within{outline:2px solid var(--rf-ring)}`;

export const CHAT_CSS = LAUNCHER_CSS + COUNT_CSS + HEAD + THREAD + WRITE;

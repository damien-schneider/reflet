const FONT =
  "ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

/**
 * A page can restyle every element it can reach. It cannot reach into the
 * shadow root, and important rules of the host win over the page's own, so the
 * widget looks the same on a site that sets `div { display: none !important }`.
 */
export const HOST_CSS = `
:host{all:initial!important;display:block!important;visibility:visible!important;opacity:1!important;contain:none!important;transform:none!important;filter:none!important;font:400 14px/1.5 ${FONT}!important;letter-spacing:-.005em!important;color:var(--rf-ink)!important;text-align:left!important;-webkit-text-size-adjust:100%!important}
:host([data-floating]){position:relative!important;z-index:2147482980!important}
:host([hidden]){display:none!important}
:host([data-covered]) :is(.launcher,.card){visibility:hidden}
@media (max-width:480px){:host([data-crowded]) :is(.launcher,.card){visibility:hidden}}`;

const ELEMENTS = `
*,*::before,*::after{box-sizing:border-box}
h2,h3,h4,p,ul,ol,figure{margin:0;padding:0;font:inherit;letter-spacing:inherit}
ul,ol{list-style:none}
button,input,textarea,select{margin:0;font:inherit;letter-spacing:inherit;color:inherit}
button{padding:0;border:0;background:none;text-align:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
button:disabled{cursor:default}
a{color:inherit}
svg{display:block;flex:none;width:1em;height:1em;overflow:visible}
img{display:block}
[hidden]{display:none!important}
:focus-visible{outline:2px solid var(--rf-ring);outline-offset:2px}
:focus:not(:focus-visible),h2:focus,.panel:focus{outline:none}
.sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`;

const PANEL = `
.panel{display:flex;flex-direction:column;gap:16px;padding:16px;border-radius:24px;background:var(--rf-surface);box-shadow:var(--rf-shadow);overflow-wrap:anywhere}
.panel.floating{position:fixed;bottom:20px;width:400px;max-width:calc(100vw - 40px);max-height:min(680px,calc(100dvh - 40px));animation:rf-in .2s cubic-bezier(.2,.8,.2,1)}
.panel.floating.right{right:20px;transform-origin:100% 100%}
.panel.floating.left{left:20px;transform-origin:0 100%}
.panel.inline{width:100%;box-shadow:inset 0 0 0 1px var(--rf-line)}
.head{display:flex;flex:none;align-items:center;gap:10px;min-height:36px;padding:0 0 0 4px}
.head-title{flex:1;min-width:0;color:var(--rf-title);font-size:17px;font-weight:600;line-height:24px;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.scroll{flex:1;min-height:0;margin:0 -16px;padding:0 16px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--rf-faint) transparent}
@keyframes rf-in{from{opacity:0;transform:translateY(8px) scale(.98)}}`;

/** Who a widget speaks for, and who made it. */
export const SIGNATURE_CSS = `
.logo{flex:none;width:28px;height:28px;border-radius:50%;object-fit:cover;background:var(--rf-pill);color:var(--rf-title);font-size:13px;font-weight:600;line-height:28px;text-align:center}
.powered{display:flex;flex:none;align-items:center;justify-content:center;gap:6px;min-height:20px;color:var(--rf-muted);font-size:13px;text-decoration:none}
.powered svg:first-of-type{width:16px;height:16px}
.powered svg:last-of-type{width:44px;height:15px}`;

export const BUTTONS_CSS = `
.button{display:inline-flex;flex:none;align-items:center;justify-content:center;gap:8px;min-height:36px;padding:7px 15px;border-radius:12px;background:var(--rf-action);box-shadow:inset 0 0 0 1px var(--rf-edge);color:var(--rf-action-text);font-weight:500;line-height:20px;text-align:center;text-decoration:none;transition:opacity .14s,background-color .14s,transform .14s}
.button.wide{width:100%}
.button.quiet{background:none;box-shadow:none;color:var(--rf-ink)}
.button.pill{background:var(--rf-pill);box-shadow:none;color:var(--rf-ink)}
.button:active{transform:scale(.985)}
.button:disabled,.button[aria-disabled=true]{opacity:.5;transform:none}
.icon-button{display:grid;flex:none;place-items:center;width:32px;height:32px;border-radius:8px;color:var(--rf-muted);font-size:18px;transition:color .14s,background-color .14s}
.text-button{border-radius:6px;font-size:13px;font-weight:500;line-height:20px}
@media (hover:hover){
.button:not(:disabled):hover{opacity:.9}
.button.quiet:not(:disabled):hover,.button.pill:not(:disabled):hover{opacity:1;background:var(--rf-selected)}
.icon-button:hover{color:var(--rf-ink);background:var(--rf-hover)}
.text-button:hover,.powered:hover{text-decoration:underline;text-underline-offset:3px}
}`;

/** iOS zooms into any field with smaller letters, so on touch no rule can make them smaller. */
export const FIELDS_CSS = `
.label{display:block;margin-bottom:6px;font-size:13px;font-weight:500;line-height:20px}
.field{display:block;width:100%;padding:11px 14px;border:0;border-radius:12px;background:var(--rf-well);line-height:22px;resize:none;-webkit-appearance:none;appearance:none}
.field::placeholder{color:var(--rf-muted);opacity:1}
.field:focus-visible{outline:1.5px solid color-mix(in srgb,var(--rf-ring) 62%,transparent);outline-offset:-1.5px}
.field[aria-invalid=true]{box-shadow:inset 0 0 0 1.5px var(--rf-error)}
.field:disabled{opacity:.6}
@media (pointer:coarse){input,select,textarea{font-size:16px!important}}`;

const COMPOSER = `
.composer{position:relative;display:flex;flex:none;align-items:flex-end;gap:2px;padding:2px;border-radius:12px;background:var(--rf-well)}
.composer:focus-within{outline:1.5px solid color-mix(in srgb,var(--rf-ring) 62%,transparent);outline-offset:-1.5px}
.composer .field{flex:1;min-width:0;max-height:120px;padding:9px 14px;background:none}
.composer .field:focus-visible{outline:none}
.composer .button{min-height:40px;border-radius:10px}
.composer .icon-button{height:40px}`;

const CONTENT = `
.note{color:var(--rf-muted);font-size:13px;line-height:20px}
.error{color:var(--rf-error);font-size:13px;line-height:20px}
.well{padding:12px 14px;border-radius:12px;background:var(--rf-well)}
.avatar{flex:none;border-radius:50%;object-fit:cover;background:var(--rf-pill);color:var(--rf-muted);font-weight:600;text-align:center}
.message{display:flex;flex-direction:column;align-items:center;gap:4px;margin:auto 0;padding:32px 24px;color:var(--rf-muted);font-size:13px;line-height:20px;text-align:center}
.message strong{color:var(--rf-title);font-size:15px;font-weight:600;line-height:22px}
.message .button{margin-top:12px}
.bone{border-radius:6px;background:var(--rf-pill);animation:rf-breathe 1.6s ease-in-out infinite}
@keyframes rf-breathe{50%{opacity:.45}}`;

/** A bigger target for a finger. */
const DEVICES = `
@media (pointer:coarse){
.button{min-height:44px}
.icon-button{width:44px;height:44px}
.composer .button,.composer .icon-button{min-height:44px;height:44px}
}
@media (max-width:480px){
.panel.floating{right:8px;left:8px;bottom:max(8px,env(safe-area-inset-bottom));width:auto;max-width:none;max-height:calc(100dvh - 16px)}
}
@media (prefers-reduced-motion:reduce){
*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
}
@media (forced-colors:active){
.panel,.button,.field,.composer{border:1px solid CanvasText}
}`;

export const LAUNCHER_CSS = `
.launcher{position:fixed;bottom:calc(20px + var(--rf-lift,0px));display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 16px;border-radius:22px;background:var(--rf-action);box-shadow:inset 0 0 0 1px var(--rf-edge),0 1px 3px rgb(31 29 20 / .16),0 8px 24px rgb(31 29 20 / .16);color:var(--rf-action-text);font-weight:500;transition:transform .14s,bottom .2s;animation:rf-in .2s cubic-bezier(.2,.8,.2,1)}
.launcher.right{right:20px}
.launcher.left{left:20px}
.launcher svg{font-size:18px}
.launcher.icon{justify-content:center;width:44px;padding:0}
.launcher:active{transform:scale(.97)}
@media (hover:hover){.launcher:hover{transform:translateY(-1px)}}
@media (max-width:480px){.launcher{bottom:calc(max(16px,env(safe-area-inset-bottom)) + var(--rf-lift,0px))}.launcher.right{right:16px}.launcher.left{left:16px}}`;

/** How many things wait behind a button. */
export const COUNT_CSS =
  ".count{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:var(--rf-error);box-shadow:0 0 0 2px var(--rf-surface);color:var(--rf-surface);font-size:12px;font-weight:600;line-height:20px;text-align:center}";

export const BASE_CSS: string = [
  HOST_CSS,
  ELEMENTS,
  PANEL,
  SIGNATURE_CSS,
  BUTTONS_CSS,
  FIELDS_CSS,
  COMPOSER,
  CONTENT,
].join("");

/** Goes last: it corrects what a widget adds on top of the base. */
export const DEVICES_CSS = DEVICES;

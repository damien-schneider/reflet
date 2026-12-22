/**
 * The survey card, for the script widget and for the SDK. Every rule hangs off
 * `.rf-survey`, so the card looks the same in a shadow root and in a page. The
 * colors come from `themeCss`, set on the card or on something around it.
 */
const CARD = `
.rf-survey{position:relative;box-sizing:border-box;width:100%;padding:20px;border-radius:24px;background:var(--rf-surface);color:var(--rf-ink);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.5;letter-spacing:-.005em;text-align:left;text-transform:none;-webkit-font-smoothing:antialiased;overflow:hidden}
.rf-survey *,.rf-survey *::before,.rf-survey *::after{box-sizing:border-box}
.rf-survey :where(h2,p){margin:0;font:inherit}
.rf-survey :where(fieldset){min-width:0;margin:0;padding:0;border:0}
.rf-survey :is(button,input,textarea){letter-spacing:inherit;text-transform:inherit}
.rf-survey :where(button,input,textarea,a){margin:0;font:inherit;color:inherit}
.rf-survey :where(button){padding:0;border:0;background:none;cursor:pointer}
.rf-survey :where(button:disabled){cursor:default}
.rf-survey [hidden]{display:none}
.rf-survey :where(button,a,input,textarea):focus-visible{outline:2px solid var(--rf-ring);outline-offset:2px}
.rf-survey[data-variant=floating]{max-height:calc(100dvh - 40px);overflow-y:auto;box-shadow:var(--rf-shadow);animation:rfs-enter .32s cubic-bezier(.2,.8,.2,1)}
.rf-survey[data-variant=inline]{box-shadow:inset 0 0 0 1px var(--rf-line)}
.rf-survey[data-variant=page]{max-width:560px;margin:0 auto;padding:32px;box-shadow:var(--rf-shadow);font-size:15px}
.rfs-progress{height:3px;margin:0 44px 20px 0;border-radius:2px;background:var(--rf-pill);overflow:hidden}
.rfs-progress-fill{height:100%;border-radius:2px;background:var(--rf-ink);transform-origin:left;transition:transform .32s cubic-bezier(.2,.8,.2,1)}
.rfs-close{position:absolute;top:10px;right:12px;display:grid;place-items:center;width:32px;height:32px;border-radius:8px;color:var(--rf-muted);font-size:18px;transition:background-color .14s,color .14s}
.rfs-close svg{width:18px;height:18px}
.rfs-step{display:flex;flex-direction:column;gap:16px;animation:rfs-step-in .2s cubic-bezier(.2,.8,.2,1)}
.rfs-heading{display:flex;flex-direction:column;gap:6px}
.rf-survey .rfs-title{color:var(--rf-title);font-size:20px;font-weight:600;line-height:1.3;letter-spacing:-.025em;text-wrap:balance;outline:none}
.rf-survey[data-variant=page] .rfs-title{font-size:24px}
.rfs-description{color:var(--rf-muted);text-wrap:pretty;white-space:pre-line}
.rfs-error{color:var(--rf-error);font-size:13px;line-height:20px}`;

const SCALE = `
.rfs-scale{display:grid;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;padding:0;border-radius:12px;background:var(--rf-well)}
.rf-survey .rfs-scale-option{display:grid;place-items:center;min-width:0;height:40px;border-radius:12px;color:var(--rf-body);font-weight:500;font-variant-numeric:tabular-nums;transition:background-color .14s,color .14s,transform .14s}
.rf-survey .rfs-scale-option:active{transform:scale(.94)}
.rf-survey .rfs-scale-option:is([aria-pressed=true],[aria-checked=true]){background:var(--rf-action);box-shadow:inset 0 0 0 1px var(--rf-edge);color:var(--rf-action-text);font-weight:600}
.rfs-scale:is([data-style=star],[data-style=emoji]){display:flex;gap:4px;margin-left:-8px;background:none}
.rf-survey :is([data-style=star],[data-style=emoji]) .rfs-scale-option{flex:0 1 48px;height:48px;background:none;box-shadow:none}
.rf-survey [data-style=star] .rfs-scale-option{color:var(--rf-faint)}
.rf-survey [data-style=star] .rfs-scale-option[data-lit=true]{color:var(--rf-ochre)}
.rfs-scale[data-style=star] svg{width:28px;height:28px}
.rf-survey [data-style=emoji] .rfs-scale-option{font-size:28px;line-height:1}
.rf-survey [data-style=emoji] .rfs-scale-option:is([aria-pressed=true],[aria-checked=true]){background:var(--rf-selected)}
.rfs-scale-labels{display:flex;justify-content:space-between;gap:16px;margin-top:-8px;color:var(--rf-muted);font-size:13px;line-height:20px}`;

const CHOICES = `
.rfs-choices{display:flex;flex-direction:column;gap:6px}
.rfs-boolean{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rf-survey .rfs-choice{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:10px 14px;border-radius:12px;background:var(--rf-well);text-align:left;transition:background-color .14s}
.rf-survey .rfs-boolean .rfs-choice{justify-content:center;font-weight:500}
.rf-survey .rfs-choice:is([aria-pressed=true],[aria-checked=true]){background:var(--rf-selected)}
.rf-survey .rfs-boolean .rfs-choice:is([aria-pressed=true],[aria-checked=true]){background:var(--rf-action);color:var(--rf-action-text)}
.rfs-indicator{display:grid;flex:none;place-items:center;width:18px;height:18px;border-radius:50%;background:var(--rf-surface);box-shadow:inset 0 0 0 1.5px var(--rf-faint)}
.rfs-indicator[data-shape=square]{border-radius:6px}
.rfs-indicator svg{width:12px;height:12px;opacity:0}
.rfs-choice:is([aria-pressed=true],[aria-checked=true]) .rfs-indicator{background:var(--rf-action);box-shadow:inset 0 0 0 1px var(--rf-edge);color:var(--rf-action-text)}
.rfs-choice:is([aria-pressed=true],[aria-checked=true]) svg{opacity:1}
.rf-survey .rfs-input{display:block;width:100%;padding:11px 14px;border:0;border-radius:12px;background:var(--rf-well);line-height:22px;resize:vertical}
.rf-survey textarea.rfs-input{min-height:92px}
.rfs-input::placeholder{color:var(--rf-muted);opacity:1}
.rf-survey .rfs-input:focus-visible{outline:1.5px solid color-mix(in srgb,var(--rf-ring) 62%,transparent);outline-offset:-1.5px}
.rfs-input-wrap{display:flex;flex-direction:column;gap:4px}
.rfs-counter{align-self:flex-end;color:var(--rf-muted);font-size:12px;font-variant-numeric:tabular-nums}
.rfs-counter[data-full=true]{color:var(--rf-error)}`;

const STEPS = `
.rfs-footer{display:flex;align-items:center;justify-content:flex-end;gap:8px}
.rf-survey .rfs-button{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:7px 15px;border-radius:12px;font-weight:500;line-height:20px;text-decoration:none;transition:background-color .14s,opacity .14s,transform .14s}
.rf-survey .rfs-button:active:not(:disabled){transform:scale(.985)}
.rf-survey .rfs-button:disabled{opacity:.5}
.rf-survey .rfs-button[data-tone=primary]{background:var(--rf-action);box-shadow:inset 0 0 0 1px var(--rf-edge);color:var(--rf-action-text)}
.rf-survey .rfs-button[data-tone=ghost]{margin-right:auto;margin-left:-15px}
.rfs-ending{align-items:center;padding:12px 0 4px;text-align:center}
.rfs-ending .rfs-heading{align-items:center}
.rf-survey .rfs-ending-mark{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--rf-olive);color:var(--rf-on-olive);font-size:22px}
.rfs-ending-mark svg{width:22px;height:22px}
.rfs-skeleton{display:flex;flex-direction:column;gap:12px}
.rfs-skeleton-line{height:14px;border-radius:6px;background:var(--rf-pill);animation:rfs-pulse 1.6s ease-in-out infinite}
.rfs-skeleton-line:first-child{width:70%;height:22px}
.rfs-skeleton-line:last-child{height:40px;border-radius:12px}
@keyframes rfs-enter{from{opacity:0;transform:translateY(8px) scale(.98)}}
@keyframes rfs-step-in{from{opacity:0;transform:translateX(8px)}}
@keyframes rfs-pulse{50%{opacity:.45}}`;

const DEVICES = `
@media (hover:hover){
.rfs-close:hover{background:var(--rf-hover);color:var(--rf-ink)}
.rf-survey .rfs-scale-option:not([aria-pressed=true],[aria-checked=true]):hover,.rf-survey .rfs-choice:not([aria-pressed=true],[aria-checked=true]):hover{background:var(--rf-selected)}
.rfs-scale[data-style=star]:has(>:hover) .rfs-scale-option{color:var(--rf-ochre)}
.rfs-scale[data-style=star] .rfs-scale-option:hover{background:none}
.rfs-scale[data-style=star] .rfs-scale-option:hover~.rfs-scale-option{color:var(--rf-faint)}
.rf-survey .rfs-button[data-tone=primary]:not(:disabled):hover{opacity:.9}
.rf-survey .rfs-button[data-tone=ghost]:not(:disabled):hover{background:var(--rf-hover)}
}
@media (pointer:coarse){
.rf-survey .rfs-button,.rf-survey .rfs-scale-option{min-height:44px}
.rfs-close{top:6px;right:8px;width:44px;height:44px}
.rf-survey .rfs-input{font-size:16px}
}
@media (max-width:480px){.rf-survey[data-variant=page]{padding:24px 20px}}
@media (prefers-reduced-motion:reduce){.rf-survey,.rf-survey *{animation:none!important;transition:none!important}}
@media (forced-colors:active){.rf-survey,.rfs-scale-option,.rfs-choice,.rfs-button,.rfs-input{border:1px solid CanvasText!important}}`;

export const SURVEY_CSS: string = CARD + SCALE + CHOICES + STEPS + DEVICES;

/** Where a survey that comes up by itself sits on the page. */
export const SURVEY_LAYER_CSS = `
.rfs-layer{position:fixed;z-index:3;bottom:max(20px,env(safe-area-inset-bottom));width:min(400px,calc(100vw - 32px))}
.rfs-layer[data-position=bottom_right]{right:20px}
.rfs-layer[data-position=bottom_left]{left:20px}
.rfs-layer[data-position=center]{inset:0;display:grid;place-items:center;width:auto;padding:16px;background:rgb(31 29 20 / .32);animation:rfs-fade .2s ease-out}
.rfs-layer[data-position=center]>*{width:100%;max-width:544px}
.rf-survey .powered{margin-top:16px;color:var(--rf-muted);font-size:13px}
:has(~.rfs-layer)>.launcher{visibility:hidden}
@media (max-width:480px){.rfs-layer:not([data-position=center]){right:8px;bottom:max(8px,env(safe-area-inset-bottom));left:8px;width:auto}}
@keyframes rfs-fade{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.rfs-layer{animation:none}}`;

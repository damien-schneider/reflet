import {
  BUTTONS_CSS,
  FIELDS_CSS,
  HOST_CSS,
  SIGNATURE_CSS,
} from "@reflet/widget-core/theme/base-css";
import type { WidgetTheme } from "@reflet/widget-core/theme/theme-css";
import { themeCss } from "@reflet/widget-core/theme/theme-css";

const STYLE_ID = "reflet-feedback-styles";
const THEMES: readonly WidgetTheme[] = ["light", "dark", "auto"];

const themesOf = (selector: (attribute: string) => string): string =>
  THEMES.map((theme) =>
    themeCss({ selector: selector(`[data-theme="${theme}"]`), theme })
  ).join("");

/** The button sits in the page, where a class of the app has to reach it, so its rules name the wrapper. */
const TRIGGER_CSS = `${themesOf((theme) => `[data-reflet-feedback]${theme}`)}
[data-reflet-feedback] .reflet-trigger{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:auto;min-height:36px;margin:0;padding:7px 15px;border:0;border-radius:12px;background:var(--rf-action);box-shadow:inset 0 0 0 1px var(--rf-edge);color:var(--rf-action-text);font:500 14px/20px ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:-.005em;text-transform:none;cursor:pointer;transition:opacity .14s,transform .14s}
[data-reflet-feedback] .reflet-trigger svg{width:16px;height:16px}
[data-reflet-feedback] .reflet-trigger:active{transform:scale(.985)}
[data-reflet-feedback] .reflet-trigger:focus-visible{outline:2px solid var(--rf-ring);outline-offset:2px}
@media (hover:hover){[data-reflet-feedback] .reflet-trigger:hover{opacity:.9}}
@media (pointer:coarse){[data-reflet-feedback] .reflet-trigger{min-height:44px}}
@media (prefers-reduced-motion:reduce){[data-reflet-feedback] .reflet-trigger{transition:none}}`;

export function injectTriggerStyles(): void {
  if (
    typeof document === "undefined" ||
    document.querySelector(`#${STYLE_ID}`)
  ) {
    return;
  }
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = TRIGGER_CSS;
  document.head.append(style);
}

const FRAME_CSS = `
*,*::before,*::after{box-sizing:border-box}
h2,p,ul{margin:0;padding:0;font:inherit}
button,input,textarea{margin:0;font:inherit;letter-spacing:inherit;color:inherit}
button{border:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
button:disabled{cursor:default}
:focus-visible{outline:2px solid var(--rf-ring);outline-offset:2px}
.dialog{position:fixed;inset:0;width:440px;max-width:calc(100vw - 32px);height:fit-content;max-height:calc(100dvh - 48px);margin:auto;padding:20px;border:0;border-radius:24px;background:var(--rf-surface);box-shadow:var(--rf-shadow);color:var(--rf-ink);overflow-x:hidden;overflow-y:auto;overflow-wrap:anywhere;overscroll-behavior:contain;animation:rf-dialog .2s cubic-bezier(.2,.8,.2,1)}
.dialog::backdrop{background:rgb(31 29 20 / .32);animation:rf-backdrop .2s ease-out}
.dialog[data-closing=true]{animation:rf-dialog-out .14s ease-in forwards}
.dialog[data-closing=true]::backdrop{animation:rf-backdrop-out .14s ease-in forwards}
@keyframes rf-dialog{from{opacity:0;transform:translateY(8px) scale(.98)}}
@keyframes rf-dialog-out{to{opacity:0;transform:translateY(8px) scale(.98)}}
@keyframes rf-backdrop{from{opacity:0}}
@keyframes rf-backdrop-out{to{opacity:0}}
@keyframes rf-spin{to{transform:rotate(360deg)}}`;

const FORM_CSS = `
.head{display:flex;align-items:center;gap:8px;min-height:32px;margin-bottom:12px}
.head h2{flex:1;min-width:0;color:var(--rf-title);font-size:17px;font-weight:600;line-height:24px;letter-spacing:-.02em}
.head .icon-button{margin-right:-6px;padding:0}
.icon-button svg{width:18px;height:18px}
.form{display:flex;flex-direction:column;gap:8px}
.form textarea{height:96px;max-height:40dvh;overflow-y:auto}
@supports (field-sizing:content){.form textarea{height:auto;min-height:96px;field-sizing:content}}
.email{margin-top:8px}
.hint{margin-top:6px;color:var(--rf-muted);font-size:13px;line-height:19px}
.error{color:var(--rf-error);font-size:13px;line-height:19px}
.actions{display:flex;justify-content:flex-end;gap:4px;margin-top:8px}
.spinner{flex:none;width:14px;height:14px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:rf-spin .7s linear infinite}
.trap{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.sent{display:flex;flex-direction:column;align-items:center;padding:20px 8px 4px;color:var(--rf-muted);font-size:14px;line-height:21px;text-align:center}
.sent svg{width:22px;height:22px}
.sent-mark{display:grid;place-items:center;width:44px;height:44px;margin-bottom:12px;border-radius:50%;background:var(--rf-olive);color:var(--rf-on-olive)}
.sent h2{color:var(--rf-title);font-size:17px;font-weight:600;line-height:24px;letter-spacing:-.02em}
.sent p{max-width:320px;margin-top:4px;text-wrap:pretty}
.sent .button{margin-top:20px}
.powered{margin-top:16px}`;

const DEVICES_CSS = `
@media (pointer:coarse){.button{min-height:44px}.icon-button{width:44px;height:44px}.field{font-size:16px}}
@media (max-width:640px){
.dialog{inset:auto 0 0;width:auto;max-width:none;max-height:calc(100dvh - 24px);margin:0;padding-bottom:max(20px,env(safe-area-inset-bottom));border-radius:24px 24px 0 0}
}
@media (prefers-reduced-motion:reduce){*,.dialog,.dialog::backdrop{animation-duration:1ms!important;transition:none!important}}
@media (forced-colors:active){.dialog,.button,.field{border:1px solid CanvasText}}`;

export const DIALOG_CSS: string = [
  HOST_CSS,
  themesOf((theme) => `:host(${theme})`),
  BUTTONS_CSS,
  FIELDS_CSS,
  SIGNATURE_CSS,
  FRAME_CSS,
  FORM_CSS,
  DEVICES_CSS,
].join("");

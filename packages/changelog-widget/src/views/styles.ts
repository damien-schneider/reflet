import { RELEASE_CSS } from "@reflet/widget-core/release/release";

const CARD = `
.card{position:fixed;bottom:calc(20px + var(--rf-lift,0px));display:flex;flex-direction:column;gap:4px;width:316px;max-width:calc(100vw - 32px);padding:16px;border-radius:20px;background:var(--rf-surface);box-shadow:var(--rf-shadow);overflow-wrap:anywhere;animation:rf-in .2s cubic-bezier(.2,.8,.2,1)}
.card.right{right:20px}
.card.left{left:20px}
.card-top{display:flex;align-items:center;justify-content:space-between;margin:-6px -6px 0 0}
.card-text{display:-webkit-box;overflow:hidden;color:var(--rf-body);-webkit-box-orient:vertical;-webkit-line-clamp:2}
.card .release-image{max-height:148px;border-radius:12px}
.card-open{align-self:flex-start;margin-top:6px}
.card-open::after{content:"";position:absolute;inset:0;border-radius:inherit}
.card .icon-button{z-index:1}
.card-open:focus-visible{outline:none}
.card:has(.card-open:focus-visible){outline:2px solid var(--rf-ring);outline-offset:2px}
@media (hover:hover){.card:hover .card-open{text-decoration:underline;text-underline-offset:3px}}
@media (max-width:480px){.card{bottom:calc(max(16px,env(safe-area-inset-bottom)) + var(--rf-lift,0px))}.card.right{right:16px}.card.left{left:16px}}`;

const CENTER = `
.scrim{position:fixed;inset:0;background:rgb(20 19 13 / .32);animation:rf-in .2s}
.panel.center{inset:0;margin:auto;height:fit-content}`;

export const CHANGELOG_CSS = RELEASE_CSS + CARD + CENTER;

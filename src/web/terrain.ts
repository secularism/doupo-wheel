import { obstacles } from '../engine/routes.js';
export const xy = (i: number) => [(i % 9) * 40 + 20, Math.floor(i / 9) * 52 + 26] as const;
export function fallback() {
  return `<svg viewBox="0 0 360 260" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="terrain" x2=".25" y2="1"><stop stop-color="#455f55"/><stop offset="1" stop-color="#192d32"/></linearGradient>
 <g id="pine"><path fill="#122e2c" d="M0 -22L-7 -6H-4L-10 5H-2V10H2V5H10L4 -6H7Z"/><path fill="#63816a" d="M0 -22L-7 -6L0 -10Z"/></g></defs>
 <rect width="360" height="260" fill="url(#terrain)"/>
 <path fill="#68857555" d="M0 30Q95 75 137 41T300 64L360 135Q200 65 150 97T0 81Z"/>
 <path d="M242 -15Q170 60 222 130T125 274" stroke="#76a99b" stroke-width="21" fill="none"/>
 <path d="M242 -15Q170 60 222 130T125 274" stroke="#2a6471" stroke-width="16" fill="none"/>
 ${Array.from({ length: 45 }, (_, i) => {
   const [x, y] = xy(i);
   if (obstacles.has(i))
     return `<g transform="translate(${x} ${y})"><path fill="#223838" d="M-21 15L-6 -22L3 -9L8 -14L22 15Z"/><path fill="#afc7b5" d="M-14 -3L-6 -22L3 -9L8 -14L14 -2L7 -7L2 -2L-5 -12Z"/><use href="#pine" x="11" y="12"/></g>`;
   return `<circle cx="${x}" cy="${y}" r="2" fill="#e4d7ab66"/>`;
 }).join('')}
 <path d="M198 144l43 -26" stroke="#b88b55" stroke-width="12" stroke-dasharray="5 1"/>
 <polyline stroke="#ffe297" stroke-dasharray="5 4" stroke-width="3" fill="none"/></svg>`;
}

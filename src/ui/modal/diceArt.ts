/** The six pictures of 魚蝦蟹 and the dealer's hand, as inline SVG: flat woodblock colours, one ink line. */
import type { DiceFace } from '../../core/types';

const INK = '#1c0a08';
const svg = (body: string): string => `<svg viewBox="0 0 100 100" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const eye = (x: number, y: number, r = 3.4): string => `<circle cx="${x}" cy="${y}" r="${r + 1.6}" fill="#fff" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="${INK}" stroke="none"/>`;

const legs = (s: 1 | -1): string => [[58, 26], [66, 30], [74, 38]].map(([y, dx], i) =>
  `<path d="M${50 + s * 22} ${y! - 2} q${s * 12} ${-6 + i * 5} ${s * dx! * 0.55} ${8 + i * 5}" stroke="#a8201a" stroke-width="5"/>`).join('');
const claw = (s: 1 | -1): string =>
  `<path d="M${50 + s * 20} 46 q${s * 14} -6 ${s * 14} -18" stroke="#a8201a" stroke-width="6"/>
   <path d="M${50 + s * 34} 30 c${s * -12} -4 ${s * -12} -20 ${s * 2} -22 c${s * -4} 8 ${s * 2} 10 ${s * 4} 10 c${s * 2} -4 ${s * 6} -6 ${s * 6} -10 c${s * 10} 8 ${s * 4} 24 ${s * -12} 22 z" fill="#e0442e"/>`;

export const DICE_ART: Readonly<Record<DiceFace, string>> = {
  fish: svg(`
    <path d="M14 52 C24 28 54 24 72 48 L90 32 C86 46 86 56 91 72 L72 56 C54 80 24 76 14 52 Z" fill="#e2402c"/>
    <path d="M38 31 C44 18 58 18 66 26 C62 32 60 34 60 37" fill="#f0a030"/><path d="M42 72 c4 10 14 10 18 6 l-3 -10" fill="#f0a030"/>
    <path d="M33 34 C40 44 40 60 33 71" stroke-width="2.4"/>
    <g stroke-width="2" stroke="#8a1a12"><path d="M46 42 q5 5 0 10 M46 54 q5 5 0 10 M55 39 q5 5 0 10 M55 51 q5 5 0 10 M64 46 q4 5 0 9"/></g>
    <path d="M80 42 l5 -2 M79 52 l7 0 M80 61 l6 3" stroke-width="2"/>${eye(25, 47)}<path d="M15 55 q5 3 8 1" stroke-width="2.4"/>`),
  prawn: svg(`
    <path d="M70 18 C40 8 14 30 18 58 C21 78 40 88 56 82 L52 70 C42 74 32 66 32 54 C32 36 50 28 68 36 Z" fill="#f07a3a"/>
    <path d="M56 82 l14 10 l-2 -10 l13 3 l-9 -12 l-20 -3 z" fill="#e2402c"/>
    <path d="M30 26 L42 38 M20 42 L34 47 M19 58 L33 57 M26 73 L37 65 M42 82 L45 71" stroke-width="2.6"/>
    <path d="M44 40 l6 12 M38 47 l8 11 M36 56 l9 7 M55 36 l4 12" stroke="#c0481c" stroke-width="3"/>
    <path d="M70 18 C84 16 92 26 92 40 M70 22 C80 24 86 34 84 48" stroke-width="2.2"/>${eye(62, 26, 3)}`),
  crab: svg(`${legs(1)}${legs(-1)}${claw(1)}${claw(-1)}
    <path d="M22 58 C22 40 36 36 50 36 C64 36 78 40 78 58 C78 72 64 80 50 80 C36 80 22 72 22 58 Z" fill="#e0442e"/>
    <path d="M34 52 q16 -10 32 0 M38 66 q12 8 24 0" stroke-width="2.6"/><path d="M42 37 v-9 M58 37 v-9"/>${eye(42, 25, 3)}${eye(58, 25, 3)}`),
  rooster: svg(`
    <path d="M64 58 C78 60 90 48 90 28 C84 34 80 34 78 32 C80 26 76 20 72 18 C74 32 64 40 56 42 Z" fill="#1f7a4c"/>
    <path d="M28 34 C28 24 44 22 46 34 C48 46 60 40 68 50 C76 62 64 82 46 80 C28 78 24 58 28 34 Z" fill="#f2b632"/>
    <path d="M27 26 C24 16 32 16 33 20 C34 11 41 12 41 19 C46 13 51 19 45 27 Z" fill="#e02a20"/>
    <path d="M27 34 L14 39 L27 42 Z" fill="#e8851c"/><path d="M27 43 c-4 6 -1 12 3 11 c4 -1 3 -8 1 -11" fill="#e02a20"/>
    <path d="M42 56 C48 50 62 52 64 62 C58 70 46 70 42 56 Z" fill="#c8761a"/><path d="M42 80 v11 M54 78 v12 M36 92 h12 M48 91 h13"/>${eye(35, 34, 2.8)}`),
  gourd: svg(`
    <path d="M52 20 C40 18 34 28 38 38 C41 46 26 50 24 66 C22 84 36 92 52 92 C68 92 82 84 79 66 C76 50 62 46 65 38 C69 28 64 20 52 20 Z" fill="#7cb648"/>
    <path d="M52 20 C51 12 58 8 64 10" stroke-width="4.5" stroke="#4a6a1c"/><path d="M62 12 C74 4 86 12 86 22 C76 24 66 22 62 12 Z" fill="#3f8a3a"/>
    <path d="M38 40 q14 7 26 0" stroke="#d83a26" stroke-width="5"/><path d="M50 43 l-8 13 M53 43 l8 12" stroke="#d83a26" stroke-width="4"/>
    <path d="M34 66 q0 12 9 17 M46 26 q-4 3 -3 8" stroke="#d8f0b0" stroke-width="3.4"/>`),
  coin: svg(`
    <circle cx="50" cy="50" r="38" fill="#e8b038"/><circle cx="50" cy="50" r="30" stroke-width="2.2"/>
    <rect x="39" y="39" width="22" height="22" fill="#fff6dc"/>
    <g font-family="'Noto Serif TC',serif" font-size="17" font-weight="900" fill="${INK}" stroke="none" text-anchor="middle"><text x="50" y="34">招</text><text x="50" y="79">財</text><text x="30" y="57">進</text><text x="70" y="57">寶</text></g>`),
};

/** 骰王明's hand from above: jade ring, long little fingernail. */
export const HAND_ART = `<svg viewBox="0 0 200 150" stroke="${INK}" stroke-width="3" stroke-linejoin="round">
  <path d="M200 52 L128 44 L124 118 L200 126 Z" fill="#23232e"/><path d="M134 44 L118 46 L116 114 L130 118 Z" fill="#e8e2d0"/>
  <path d="M118 48 C96 40 84 40 70 36 C50 30 30 26 22 32 C16 38 34 46 52 50 C34 48 12 48 10 56 C9 64 34 66 50 66 C34 68 14 72 16 80 C18 87 38 82 54 80 C42 86 28 94 32 100 C36 106 54 96 66 92 C84 104 100 112 117 112 Z" fill="#e2b288"/>
  <path d="M54 50 L74 54 M52 66 L74 67 M56 80 L74 79" fill="none" stroke-width="2"/><path d="M34 99 l-9 6" stroke="#f6e8d0" stroke-width="5"/>
  <path d="M58 60.5 l10 0 l0 12 l-10 0 z" fill="#3aa870"/></svg>`;

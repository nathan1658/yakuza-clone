import { ZONE_NAMES, type MinimapData, type QuestMarker } from '../../core/types';
import type { MenuItem } from '../MenuList';
import { el, setText, toggle } from '../dom';
import { renderMinimapArt, type MinimapArt } from '../hud/minimapArt';
import { MARKER_STYLE } from '../hud/markerStyle';
import { emptyTab, type PauseTabBuilder, type PauseTabEnv } from './pauseTab';

/** Metres of street around the walkable district worth showing. */
const VIEW = { minX: -132, minZ: -204, maxX: 132, maxZ: 74 };
const ORDER: readonly QuestMarker['kind'][] = ['task', 'main', 'substory', 'taxi', 'save', 'shop'];

let art: MinimapArt | null = null;
let artOf: MinimapData | null = null;

/** 地圖: the whole district; picking a place pins it, and the HUD points the way. */
export const buildMap: PauseTabBuilder = (env) => {
  const { narrative, entities, input, world } = env.ctx;
  const p = entities.player.position;
  const dist = (m: QuestMarker): number => Math.hypot(m.position.x - p.x, m.position.z - p.z);
  const markers = [...narrative.getActiveMarkers()]
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || dist(a) - dist(b));
  if (markers.length === 0) return emptyTab(env, '暫時冇地標', '周圍行下。');
  const canvas = el('canvas', 'yk-map-canvas', env.detail);
  const caption = el('div', 'yk-map-caption', env.detail);
  const capName = el('b', '', caption);
  const capHint = el('span', '', caption);
  const draw = (sel: QuestMarker): void => drawMap(env, canvas, markers, sel);
  const items = markers.map((m): MenuItem => {
    const style = MARKER_STYLE[m.kind];
    const row = el('div', `yk-row yk-mapmark is-${m.kind}`, env.list);
    const icon = el('span', 'yk-mapmark-icon', row, style.icon);
    icon.style.setProperty('--mark', style.color);
    el('span', 'yk-row-zh', row, m.label || style.zh);
    // Four taxi stands and five phones: say which street.
    if (m.kind === 'taxi' || m.kind === 'save') el('span', 'yk-row-en', row, ZONE_NAMES[world.getZoneAt(m.position)].zh);
    el('span', 'yk-mapmark-dist', row, `${Math.round(dist(m))}米`);
    toggle(row, 'is-pinned', env.pin.id === m.id);
    return {
      el: row,
      enabled: true,
      focus: () => {
        setText(capName, `${style.zh}　${m.label ?? ''}`);
        const key = input.getLabel('confirm');
        setText(capHint, m.kind === 'main' || m.kind === 'task' ? '畫面會一直指住呢度' : env.pin.id === m.id ? `[${key}] 取消標記` : `[${key}] 標記，畫面會指路`);
        draw(m);
      },
      activate: () => {
        if (m.kind === 'main' || m.kind === 'task') return false;
        env.pin.id = env.pin.id === m.id ? null : m.id;
        env.refresh();
        return true;
      },
    };
  });
  return items;
};

function drawMap(env: PauseTabEnv, canvas: HTMLCanvasElement, markers: readonly QuestMarker[], sel: QuestMarker): void {
  const { world, entities } = env.ctx;
  const data = world.getMinimapData();
  if (!art || artOf !== data) {
    art = renderMinimapArt(data);
    artOf = data;
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(canvas.clientWidth * dpr);
  const h = Math.round(canvas.clientHeight * dpr);
  if (w < 8 || h < 8) return;
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const k = Math.min(w / (VIEW.maxX - VIEW.minX), h / (VIEW.maxZ - VIEW.minZ));
  const ox = w / 2 - ((VIEW.minX + VIEW.maxX) / 2) * k;
  const oz = h / 2 - ((VIEW.minZ + VIEW.maxZ) / 2) * k;
  const X = (x: number): number => ox + x * k;
  const Z = (z: number): number => oz + z * k;
  g.fillStyle = '#0a0810';
  g.fillRect(0, 0, w, h);
  g.imageSmoothingQuality = 'high';
  g.drawImage(art.image, X(art.minX), Z(art.minZ), (art.image.width / art.scale) * k, (art.image.height / art.scale) * k);
  const u = Math.max(1, h / 700);
  const text = (s: string, x: number, y: number, size: number, color: string, serif = false): void => {
    g.font = `${serif ? 900 : 700} ${Math.round(size)}px ${serif ? "'Noto Serif TC', serif" : "'Noto Sans TC', sans-serif"}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 4 * u;
    g.strokeStyle = 'rgba(7, 6, 10, 0.85)';
    g.strokeText(s, x, y);
    g.fillStyle = color;
    g.fillText(s, x, y);
  };
  for (const l of data.labels) text(l.text, X(l.x), Z(l.z), 15 * u, 'rgba(244, 236, 216, 0.62)', true);

  const s = MARKER_STYLE[sel.kind];
  const at = { x: X(sel.position.x), y: Z(sel.position.z) };
  g.strokeStyle = s.color;
  g.lineWidth = 2 * u;
  g.setLineDash([6 * u, 6 * u]);
  g.beginPath();
  g.moveTo(X(entities.player.position.x), Z(entities.player.position.z));
  g.lineTo(at.x, at.y);
  g.stroke();
  g.setLineDash([]);
  // The one picked goes on last, so nothing covers it.
  for (const m of [...markers.filter((m) => m !== sel), sel]) {
    const st = MARKER_STYLE[m.kind];
    const x = X(m.position.x);
    const y = Z(m.position.z);
    const big = m === sel;
    const r = (big ? 15 : 10) * u;
    if (big) {
      g.beginPath();
      g.arc(x, y, r * 1.6, 0, Math.PI * 2);
      g.strokeStyle = st.color;
      g.lineWidth = 2.5 * u;
      g.stroke();
    }
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = st.color;
    g.fill();
    g.lineWidth = 2 * u;
    g.strokeStyle = env.pin.id === m.id ? '#ffd978' : '#07060a';
    g.stroke();
    g.font = `900 ${Math.round(r * 1.15)}px 'Noto Sans TC', sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#07060a';
    g.fillText(st.icon, x, y + u);
  }
  const p = entities.player;
  g.save();
  g.translate(X(p.position.x), Z(p.position.z));
  // North is up: facing θ looks along (sin θ, cos θ), and +z is down the page.
  g.rotate(Math.PI - p.facing);
  const a = 13 * u;
  g.beginPath();
  g.moveTo(0, -a);
  g.lineTo(a * 0.7, a * 0.75);
  g.lineTo(0, a * 0.35);
  g.lineTo(-a * 0.7, a * 0.75);
  g.closePath();
  g.fillStyle = '#f4ecd8';
  g.fill();
  g.lineWidth = 2 * u;
  g.strokeStyle = '#c3122f';
  g.stroke();
  g.restore();
  text('北', w - 26 * u, 28 * u, 20 * u, '#ffd978', true);
}

import type { SkillBranch, SkillView } from '../../core/types';
import type { MenuItem } from '../MenuList';
import { el, toggle } from '../dom';
import { fillDetail, type PauseTabBuilder } from './pauseTab';

const BRANCHES: readonly { id: SkillBranch; zh: string; en: string }[] = [
  { id: 'body', zh: '身體', en: 'BODY' },
  { id: 'brawler', zh: '街頭', en: 'BRAWLER' },
  { id: 'wingChun', zh: '詠春', en: 'WING CHUN' },
  { id: 'hungGar', zh: '洪拳', en: 'HUNG GAR' },
];

/** 修煉: spend experience. Body skills down the left, a column of three schools beside it. */
export const buildSkills: PauseTabBuilder = (env) => {
  const { combat, input } = env.ctx;
  const { progress } = combat;
  const skills = progress.getSkills();
  const colors = new Map<SkillBranch, string>(combat.getStyles().map((s) => [s.id, s.color]));
  const banner = el('div', 'yk-skills-exp', env.list);
  el('span', 'yk-skills-level', banner, `Lv.${progress.level} ${progress.title.zh}`);
  el('span', 'yk-skills-level-en', banner, progress.title.en);
  const bar = el('div', 'yk-skills-bar', banner);
  el('div', 'yk-skills-bar-fill', bar).style.transform = `scaleX(${progress.levelProgress.toFixed(3)})`;
  const points = el('span', 'yk-skills-points', banner);
  el('small', '', points, '可用修為');
  el('b', '', points, String(progress.exp));

  const left = el('div', 'yk-skills-col', env.list);
  const right = el('div', 'yk-skills-col', env.list);
  /** Rows of each column, to step across at the same height. */
  const cols: [number[], number[]] = [[], []];
  const items: MenuItem[] = [];
  for (const b of BRANCHES) {
    const side = b.id === 'body' ? 0 : 1;
    const col = side === 0 ? left : right;
    const open = b.id === 'body' || progress.isStyleUnlocked(b.id);
    const head = el('div', 'yk-skills-branch', col);
    const color = colors.get(b.id);
    if (color) head.style.setProperty('--style', color);
    el('b', '', head, b.zh);
    el('small', '', head, open ? b.en : `${b.en} ・ 未學識`);
    for (const s of skills.filter((v) => v.branch === b.id)) {
      cols[side].push(items.length);
      items.push(row(s, col, side));
    }
  }
  return items;

  function row(s: SkillView, col: HTMLElement, side: 0 | 1): MenuItem {
    const node = el('div', 'yk-row yk-skill', col);
    const dear = !s.owned && s.open && progress.exp < s.cost;
    toggle(node, 'is-owned', s.owned);
    toggle(node, 'is-shut', !s.owned && !s.open);
    toggle(node, 'is-dear', dear);
    toggle(node, 'is-chained', s.requires !== null);
    el('i', 'yk-skill-dot', node);
    el('span', 'yk-row-zh', node, s.nameZh);
    el('span', 'yk-skill-cost', node, s.owned ? '學識咗' : String(s.cost));
    const index = items.length;
    return {
      el: node,
      enabled: true,
      focus: () => fillDetail(env.detail, s.nameZh, s.nameEn, [s.descZh, status(s, dear)]),
      activate: () => {
        const ok = progress.learn(s.id);
        if (ok) env.refresh();
        return ok;
      },
      horizontal: (dir) => {
        const to = side + dir;
        if (to !== 0 && to !== 1) return false;
        const at = cols[side].indexOf(index);
        const other = cols[to];
        env.select(other[Math.min(other.length - 1, Math.round((at / Math.max(1, cols[side].length - 1)) * (other.length - 1)))]!);
        return true;
      },
    };
  }

  function status(s: SkillView, dear: boolean): string {
    if (s.owned) return '已經學識。';
    if (!s.open) {
      const before = s.requires ? skills.find((v) => v.id === s.requires)?.nameZh : null;
      return before && (s.branch === 'body' || progress.isStyleUnlocked(s.branch)) ? `要先學識【${before}】。` : '呢門功夫仲未有人教你。';
    }
    return dear ? `要 ${s.cost} 修為，仲爭 ${s.cost - progress.exp}。打多幾場啦。` : `[${input.getLabel('confirm')}] 用 ${s.cost} 修為學識`;
  }
};

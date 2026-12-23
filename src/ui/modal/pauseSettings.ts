import type { Difficulty, GameSettings, IAudioSystem, Quality } from '../../core/types';
import type { MenuItem } from '../MenuList';
import { menuRow } from '../MenuList';
import { el, setText } from '../dom';
import { fillDetail, type PauseTabBuilder, type PauseTabEnv } from './pauseTab';

type Bus = Parameters<IAudioSystem['setVolume']>[0];

const BUSES: readonly { bus: Bus; zh: string; en: string }[] = [
  { bus: 'master', zh: '總音量', en: 'MASTER' },
  { bus: 'music', zh: '音樂', en: 'MUSIC' },
  { bus: 'sfx', zh: '音效', en: 'SOUND FX' },
  { bus: 'ambience', zh: '環境聲', en: 'AMBIENCE' },
];
const DIFFICULTY: readonly [Difficulty, string, string][] = [
  ['easy', '街坊', '敵人少血、出手慢。想睇故事就揀呢個。'],
  ['normal', '古惑仔', '正常難度。'],
  ['hard', '紅棍', '敵人多血、打得痛、出手密。格擋同閃避要準。'],
];
const QUALITY: readonly [Quality, string, string][] = [
  ['low', '流暢', '最高幀數：關咗光暈、影同倒影細節。'],
  ['medium', '平衡', '畫質同幀數兼顧。'],
  ['high', '靚', '最靚畫面，要好啲嘅顯示卡。'],
];
const FLAGS: readonly { key: 'invertY' | 'sprintToggle' | 'shake' | 'vibration'; zh: string; en: string; line: string }[] = [
  { key: 'invertY', zh: '鏡頭上下反轉', en: 'INVERT Y', line: '推上望落，拉落望上。' },
  { key: 'sprintToggle', zh: '撳一下就跑', en: 'SPRINT TOGGLE', line: '跑步掣撳一下開，再撳一下停，唔使撳住。' },
  { key: 'shake', zh: '畫面震動', en: 'SCREEN SHAKE', line: '重擊同極技時嘅鏡頭震動。會暈就關咗佢。' },
  { key: 'vibration', zh: '手掣震動', en: 'VIBRATION', line: '打中人同捱打時手掣會震。' },
];

/** 設定: sound, camera, difficulty, picture. Also opened from the title screen. */
export const buildSettings: PauseTabBuilder = (env) => {
  const { audio, settings } = env.ctx;
  const describe = (zh: string, en: string, line: () => string) => () => fillDetail(env.detail, zh, en, [line(), '[←→] 調校']);
  return [
    ...BUSES.map(({ bus, zh, en }) => slider(env, zh, en, {
      min: 0, max: 1, step: 0.1,
      get: () => audio.getVolume(bus), set: (v) => audio.setVolume(bus, v),
      text: (v) => `${Math.round(v * 100)}%`,
    }, describe(zh, en, () => '拖動或者撳左右調校音量。'))),
    slider(env, '鏡頭速度', 'SENSITIVITY', {
      min: 0.3, max: 2.5, step: 0.1,
      get: () => settings.get('sensitivity'), set: (v) => settings.set('sensitivity', v),
      text: (v) => `×${v.toFixed(1)}`,
    }, describe('鏡頭速度', 'SENSITIVITY', () => '滑鼠、手掣同手指轉鏡頭嘅速度。')),
    choice(env, '難度', 'DIFFICULTY', 'difficulty', DIFFICULTY),
    choice(env, '畫質', 'QUALITY', 'quality', QUALITY),
    ...FLAGS.map(({ key, zh, en, line }) => choice(env, zh, en, key, [[false, '關', line], [true, '開', line]] as const)),
  ];
};

interface Range {
  min: number;
  max: number;
  step: number;
  get(): number;
  set(v: number): void;
  text(v: number): string;
}

function slider(env: PauseTabEnv, zh: string, en: string, r: Range, focus: () => void): MenuItem {
  const row = menuRow(env.list, zh, en);
  row.classList.add('yk-pslider');
  const range = el('input', 'yk-pslider-range', row);
  Object.assign(range, { type: 'range', min: String(r.min), max: String(r.max), step: String(r.step / 2), tabIndex: -1 });
  const value = el('span', 'yk-pslider-value', row);
  const show = (): void => {
    const v = r.get();
    range.value = String(v);
    range.style.setProperty('--fill', String((v - r.min) / (r.max - r.min)));
    setText(value, r.text(v));
  };
  show();
  range.addEventListener('input', () => {
    r.set(Number(range.value));
    show();
  });
  return {
    el: row,
    enabled: true,
    focus,
    horizontal: (dir) => {
      r.set(Math.min(r.max, Math.max(r.min, Math.round((r.get() + dir * r.step) * 100) / 100)));
      show();
      env.ctx.audio.playSfx('ui_move');
    },
  };
}

/** A row of values, one lit; left/right steps, confirm goes round. */
function choice<K extends 'difficulty' | 'quality' | 'invertY' | 'sprintToggle' | 'shake' | 'vibration'>(
  env: PauseTabEnv, zh: string, en: string, key: K, options: readonly (readonly [GameSettings[K], string, string])[],
): MenuItem {
  const { settings, audio } = env.ctx;
  const row = menuRow(env.list, zh, en);
  row.classList.add('yk-pchoice');
  const box = el('span', 'yk-pchoice-box', row);
  const cells = options.map(([v, label]) => {
    const cell = el('span', 'yk-pchoice-cell', box, label);
    cell.addEventListener('click', (e) => {
      e.stopPropagation();
      put(v);
      audio.playSfx('ui_move');
    });
    return cell;
  });
  const at = (): number => Math.max(0, options.findIndex(([v]) => v === settings.get(key)));
  const show = (): void => {
    const i = at();
    cells.forEach((c, k) => c.classList.toggle('is-on', k === i));
  };
  const focus = (): void => fillDetail(env.detail, zh, en, [`【${options[at()]![1]}】${options[at()]![2]}`, '[←→] 調校']);
  const put = (v: GameSettings[K]): void => {
    settings.set(key, v);
    show();
    focus();
  };
  show();
  return {
    el: row,
    enabled: true,
    focus,
    activate: () => put(options[(at() + 1) % options.length]![0]),
    horizontal: (dir) => {
      put(options[Math.min(options.length - 1, Math.max(0, at() + dir))]![0]);
      audio.playSfx('ui_move');
    },
  };
}

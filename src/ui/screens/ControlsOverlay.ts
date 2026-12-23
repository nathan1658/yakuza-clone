import type { IInputManager, InputAction } from '../../core/types';
import type { Host } from '../Host';
import type { Modal } from '../Modal';
import { el, take } from '../dom';

type Label = (a: InputAction) => string;

interface Row {
  zh: string;
  en: string;
  keys: (label: Label) => string[];
  /** Touch-mode keys when they differ from keys(label); null = no touch control. */
  touch?: ((label: Label) => string[]) | null;
  /** The same for a gamepad. */
  pad?: (label: Label) => string[];
}

const GROUPS: readonly { zh: string; en: string; rows: readonly Row[] }[] = [
  {
    zh: '行街', en: 'ON THE STREET', rows: [
      {
        zh: '移動', en: 'Move', touch: () => ['左邊拖動'], pad: () => ['左搖桿'],
        keys: (l) => [l('moveForward'), l('moveLeft'), l('moveBack'), l('moveRight')],
      },
      { zh: '視角', en: 'Camera', keys: () => ['MOUSE'], touch: () => ['右邊拖動'], pad: () => ['右搖桿'] },
      { zh: '跑', en: 'Sprint', keys: (l) => [l('sprint')], touch: () => ['搖桿推盡'] },
      { zh: '傾偈 ・ 拾嘢', en: 'Talk / pick up', keys: (l) => [l('interact')] },
      { zh: '地圖', en: 'Map', keys: (l) => [l('map')], touch: null },
      { zh: '物品', en: 'Items', keys: (l) => [l('inventory')], touch: null, pad: (l) => [l('pause')] },
      { zh: '暫停', en: 'Pause', keys: (l) => [l('pause')] },
    ],
  },
  {
    zh: '開片', en: 'IN A FIGHT', rows: [
      { zh: '輕攻擊', en: 'Light', keys: (l) => [l('lightAttack'), 'LMB'], touch: (l) => [l('lightAttack')], pad: (l) => [l('lightAttack')] },
      { zh: '重攻擊', en: 'Heavy / finisher', keys: (l) => [l('heavyAttack'), 'RMB'], touch: (l) => [l('heavyAttack')], pad: (l) => [l('heavyAttack')] },
      { zh: '防禦 ・ 格擋', en: 'Guard / parry', keys: (l) => [l('guard')] },
      { zh: '閃避', en: 'Dodge', keys: (l) => [l('dodge')] },
      { zh: '捉 ・ 掟', en: 'Grab / throw', keys: (l) => [l('grab')] },
      { zh: '極技', en: 'Heat action', keys: (l) => [l('heatAction')] },
      { zh: '鎖定', en: 'Lock on', keys: (l) => [l('lockOn')] },
      { zh: '轉目標', en: 'Next target', keys: (l) => [l('cycleTarget')], touch: null },
      {
        zh: '轉招式', en: 'Fighting style', touch: (l) => [l('styleNext')],
        keys: (l) => [l('styleNext'), l('style1'), l('style2'), l('style3')],
      },
    ],
  },
];

/** What the keys alone don't tell. */
const TIPS: readonly ((l: Label) => string)[] = [
  (l) => `啱啱好喺對方打到嗰下撳 [${l('guard')}]，就會格擋：佢企唔穩，你下一拳特別重。`,
  (l) => `輕攻擊連打中途撳 [${l('heavyAttack')}] 收尾；打得越耐先收，收尾招越勁。`,
  (l) => `打中人會儲極道值，夠一格就走近敵人撳 [${l('heatAction')}]。拎住武器、佢跌低、佢貼牆，出嘅招都唔同。`,
];

const CLOSE_ACTIONS: readonly InputAction[] = ['cancel', 'confirm', 'pause', 'inventory', 'map'];

/** Key reference card. Opens over any screen; any close key or click dismisses it. */
export class ControlsOverlay implements Modal {
  private root: HTMLDivElement | null = null;
  private resolve = (): void => {};

  constructor(private readonly host: Host, private readonly parent: HTMLElement) {}

  open(): Promise<void> {
    this.close();
    const root = el('div', 'yk-screen yk-controls', this.parent);
    this.build(root);
    root.addEventListener('click', () => this.dismiss());
    this.root = root;
    this.host.modals.push(this);
    this.host.ctx.audio.playSfx('ui_open');
    return new Promise((resolve) => { this.resolve = resolve; });
  }

  update(_dt: number, input: IInputManager | null): void {
    if (!input) return;
    if (CLOSE_ACTIONS.filter((a) => take(input, a)).length > 0) this.dismiss();
  }

  private build(root: HTMLElement): void {
    const card = el('div', 'yk-controls-card', root);
    const head = el('div', 'yk-controls-head', card);
    el('span', 'yk-controls-title', head, '操作說明');
    el('span', 'yk-controls-title-en', head, 'CONTROLS');
    const grid = el('div', 'yk-controls-grid', card);
    const { input } = this.host.ctx;
    const label: Label = (a) => input.getLabel(a);
    for (const group of GROUPS) {
      const col = el('div', 'yk-controls-col', grid);
      const name = el('div', 'yk-controls-group', col, group.zh);
      el('small', '', name, group.en);
      for (const row of group.rows) {
        const own = input.touch ? row.touch : input.pad ? row.pad : undefined;
        if (own === null) continue;
        const line = el('div', 'yk-controls-row', col);
        const names = el('span', 'yk-controls-name', line, row.zh);
        el('small', '', names, row.en);
        const keys = el('span', 'yk-controls-keys', line);
        for (const k of new Set((own ?? row.keys)(label))) el('kbd', 'yk-key', keys, k);
      }
    }
    const tips = el('ul', 'yk-controls-tip', card);
    for (const tip of TIPS) el('li', '', tips, tip(label));
    el('div', 'yk-hint yk-pause-back', card, `[${label('cancel')}] 返回`);
  }

  private dismiss(): void {
    if (!this.root) return;
    this.host.ctx.audio.playSfx('ui_close');
    this.close();
  }

  private close(): void {
    this.root?.remove();
    this.root = null;
    this.host.modals.remove(this);
    this.resolve();
  }
}

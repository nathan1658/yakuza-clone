/**
 * 修為: experience, the society title that goes with it, and the skills it
 * buys. Owns nothing in the scene; it applies the player's max HP and power
 * whenever they change and answers has() for the rest of combat.
 */
import type {
  FightingStyleId, GameContext, IProgression, ISaveable, SkillBranch, SkillId, SkillView,
} from '../core/types';

interface SkillDef {
  readonly branch: SkillBranch;
  readonly nameZh: string;
  readonly nameEn: string;
  readonly descZh: string;
  readonly cost: number;
  readonly requires?: SkillId;
}

export const SKILLS: Readonly<Record<SkillId, SkillDef>> = {
  body1: { branch: 'body', nameZh: '鐵布衫', nameEn: 'Iron Vest', descZh: '體力上限 +40。', cost: 200 },
  body2: { branch: 'body', nameZh: '鐵布衫・二', nameEn: 'Iron Vest II', descZh: '體力上限再 +60。', cost: 600, requires: 'body1' },
  body3: { branch: 'body', nameZh: '金鐘罩', nameEn: 'Golden Bell', descZh: '體力上限再 +80。', cost: 1400, requires: 'body2' },
  fist1: { branch: 'body', nameZh: '拳勁', nameEn: 'Fist Power', descZh: '所有攻擊力 +10%。', cost: 250 },
  fist2: { branch: 'body', nameZh: '拳勁・二', nameEn: 'Fist Power II', descZh: '所有攻擊力再 +10%。', cost: 700, requires: 'fist1' },
  fist3: { branch: 'body', nameZh: '拳勁・極', nameEn: 'Fist Power MAX', descZh: '所有攻擊力再 +15%。', cost: 1500, requires: 'fist2' },
  spirit1: { branch: 'body', nameZh: '氣聚丹田', nameEn: 'Gathered Qi', descZh: '極道值上升快 25%。', cost: 300 },
  spirit2: { branch: 'body', nameZh: '心如止水', nameEn: 'Still Water', descZh: '捱打唔再跌極道值，亦唔會自然流失。', cost: 800, requires: 'spirit1' },
  parry1: { branch: 'body', nameZh: '聽勁', nameEn: 'Listening Hands', descZh: '格擋時機放寬 40%。', cost: 350 },
  parry2: { branch: 'body', nameZh: '借力打力', nameEn: 'Borrowed Force', descZh: '格擋成功後嘅一擊傷害加到 2.2 倍。', cost: 800, requires: 'parry1' },
  rise: { branch: 'body', nameZh: '鯉魚打挺', nameEn: 'Kip-Up', descZh: '跌低嗰陣撳閃避，即刻彈返起身。', cost: 400 },
  br_combo: { branch: 'brawler', nameZh: '六連打', nameEn: 'Six-Hit String', descZh: '街頭輕攻擊由四下變六下。', cost: 350 },
  br_weapon: { branch: 'brawler', nameZh: '江湖兵器', nameEn: 'Weapon Hand', descZh: '兵器傷害 +25%，耐用度 +2。', cost: 450 },
  br_rush: { branch: 'brawler', nameZh: '怒火連環', nameEn: 'Rage Rush', descZh: '怒火連環拳只需三分之二極道值。', cost: 900, requires: 'br_combo' },
  wc_chain: { branch: 'wingChun', nameZh: '連環日字', nameEn: 'Endless Chain', descZh: '詠春輕攻擊加長到八下，雙掌收尾。', cost: 400 },
  wc_flow: { branch: 'wingChun', nameZh: '黐手', nameEn: 'Sticky Hands', descZh: '詠春狀態格擋成功，自動還一記掌。', cost: 700, requires: 'wc_chain' },
  wc_storm: { branch: 'wingChun', nameZh: '寸勁', nameEn: 'One-Inch Punch', descZh: '解鎖詠春極技【寸勁開山】。', cost: 900, requires: 'wc_chain' },
  hg_reach: { branch: 'hungGar', nameZh: '長橋大馬', nameEn: 'Long Bridge', descZh: '洪拳輕攻擊多一爪，範圍加大。', cost: 400 },
  hg_iron: { branch: 'hungGar', nameZh: '鐵線拳', nameEn: 'Iron Wire', descZh: '洪拳所有攻擊都有霸體，唔會被打斷。', cost: 800, requires: 'hg_reach' },
  hg_tiger: { branch: 'hungGar', nameZh: '虎鶴雙形', nameEn: 'Tiger & Crane', descZh: '解鎖洪拳極技【虎鶴雙形】。', cost: 900, requires: 'hg_reach' },
};

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** Total experience at which each level starts, and the title it carries. */
export const LEVELS: readonly { at: number; zh: string; en: string }[] = [
  { at: 0, zh: '藍燈籠', en: 'Blue Lantern' },
  { at: 250, zh: '四九仔', en: 'Forty-Niner' },
  { at: 700, zh: '草鞋', en: 'Straw Sandal' },
  { at: 1400, zh: '白紙扇', en: 'White Paper Fan' },
  { at: 2400, zh: '紅棍', en: 'Red Pole' },
  { at: 3800, zh: '雙花紅棍', en: 'Double-Flower Red Pole' },
  { at: 5600, zh: '揸Fit人', en: 'Branch Boss' },
  { at: 8000, zh: '銅鑼灣之龍', en: 'Dragon of Causeway Bay' },
];
const BASE_HP = 200;
const HP_PER_LEVEL = 8;
const HP_SKILL: Partial<Record<SkillId, number>> = { body1: 40, body2: 60, body3: 80 };
const POWER_SKILL: Partial<Record<SkillId, number>> = { fist1: 0.1, fist2: 0.1, fist3: 0.15 };

export function levelFor(total: number): number {
  let n = 1;
  for (let i = 1; i < LEVELS.length; i++) if (total >= LEVELS[i].at) n = i + 1;
  return n;
}

const sumOf = (owned: ReadonlySet<SkillId>, table: Partial<Record<SkillId, number>>): number => {
  let n = 0;
  for (const id of owned) n += table[id] ?? 0;
  return n;
};

export const maxHpFor = (level: number, owned: ReadonlySet<SkillId>): number =>
  BASE_HP + (level - 1) * HP_PER_LEVEL + sumOf(owned, HP_SKILL);
export const powerFor = (owned: ReadonlySet<SkillId>): number => 1 + sumOf(owned, POWER_SKILL);

interface Saved {
  exp: number;
  total: number;
  skills: SkillId[];
  styles: FightingStyleId[];
}

export class Progression implements IProgression, ISaveable {
  readonly saveKey = 'progress';
  exp = 0;
  totalExp = 0;
  private readonly owned = new Set<SkillId>();
  private readonly styles = new Set<FightingStyleId>(['brawler']);

  constructor(private readonly ctx: GameContext) {}

  get level(): number {
    return levelFor(this.totalExp);
  }

  get title(): { zh: string; en: string } {
    return LEVELS[this.level - 1];
  }

  get levelProgress(): number {
    const n = this.level;
    if (n >= LEVELS.length) return 1;
    const from = LEVELS[n - 1].at;
    return (this.totalExp - from) / (LEVELS[n].at - from);
  }

  addExp(amount: number): void {
    const gain = Math.max(0, Math.round(amount));
    if (gain === 0) return;
    const before = this.level;
    this.exp += gain;
    this.totalExp += gain;
    const levelUp = this.level > before;
    if (levelUp) this.apply(true);
    this.ctx.events.emit('exp:changed', { exp: this.exp, level: this.level, delta: gain, levelUp });
  }

  has(id: SkillId): boolean {
    return this.owned.has(id);
  }

  getSkills(): readonly SkillView[] {
    return SKILL_IDS.map((id) => {
      const d = SKILLS[id];
      return {
        id, branch: d.branch, nameZh: d.nameZh, nameEn: d.nameEn, descZh: d.descZh, cost: d.cost,
        owned: this.owned.has(id), open: this.isOpen(id), requires: d.requires ?? null,
      };
    });
  }

  learn(id: SkillId): boolean {
    const d = SKILLS[id];
    if (this.owned.has(id) || !this.isOpen(id) || this.exp < d.cost) return false;
    this.exp -= d.cost;
    this.owned.add(id);
    this.apply(true);
    this.ctx.events.emit('skill:learned', { id });
    this.ctx.events.emit('exp:changed', { exp: this.exp, level: this.level, delta: -d.cost, levelUp: false });
    return true;
  }

  isStyleUnlocked(id: FightingStyleId): boolean {
    return this.styles.has(id);
  }

  unlockStyle(id: FightingStyleId): void {
    if (this.styles.has(id)) return;
    this.styles.add(id);
    this.ctx.events.emit('style:unlocked', { style: id });
  }

  private isOpen(id: SkillId): boolean {
    const d = SKILLS[id];
    if (d.branch !== 'body' && !this.styles.has(d.branch)) return false;
    return d.requires === undefined || this.owned.has(d.requires);
  }

  /** Push level and skills onto the player; `heal` also fills the HP he just gained. */
  apply(heal: boolean): void {
    const p = this.ctx.entities.player;
    const max = maxHpFor(this.level, this.owned);
    const gained = max - p.maxHp;
    p.maxHp = max;
    p.stats.power = powerFor(this.owned);
    if (heal && gained > 0 && p.isAlive()) p.hp += gained;
    else if (p.hp > max) p.hp = max;
  }

  serialize(): Saved {
    return { exp: this.exp, total: this.totalExp, skills: [...this.owned], styles: [...this.styles] };
  }

  deserialize(data: unknown): void {
    const d = data as Partial<Saved> | null;
    this.clear();
    if (d && typeof d.exp === 'number' && typeof d.total === 'number') {
      this.exp = Math.max(0, d.exp);
      this.totalExp = Math.max(this.exp, d.total);
      for (const id of Array.isArray(d.skills) ? d.skills : []) if (id in SKILLS) this.owned.add(id);
      for (const id of Array.isArray(d.styles) ? d.styles : []) if (id === 'wingChun' || id === 'hungGar') this.styles.add(id);
    }
    this.apply(false);
  }

  reset(): void {
    this.clear();
    this.apply(false);
  }

  private clear(): void {
    this.exp = 0;
    this.totalExp = 0;
    this.owned.clear();
    this.styles.clear();
    this.styles.add('brawler');
  }
}

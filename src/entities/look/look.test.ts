import { describe, expect, it } from 'vitest';
import type { Accessory, BottomStyle, CharacterAppearance, HairStyle, TopStyle } from '../../core/types';
import { SKIN_BONES } from '../rig/skeleton';
import { acquireLook, buildCharacterGeometry, releaseLook } from './build';
import { PRESETS, randomLook } from './presets';

const HAIR: HairStyle[] = ['long', 'short', 'slick', 'bald', 'spiky', 'perm', 'bun', 'crew'];
const TOPS: TopStyle[] = ['tshirt', 'shirt', 'hawaiian', 'tank', 'jacket', 'leather', 'suit', 'apron', 'vest', 'singlet', 'bare'];
const BOTTOMS: BottomStyle[] = ['jeans', 'slacks', 'shorts', 'skirt'];
const ACCESSORIES: Accessory[] = ['sunglasses', 'goldChain', 'cigarette', 'watch', 'headband', 'tattooArms', 'earring', 'glasses', 'cap', 'wraps'];

const max = (a: ArrayLike<number>): number => {
  let m = -Infinity;
  for (let i = 0; i < a.length; i++) m = Math.max(m, a[i]);
  return m;
};

/** The two custom looks narrative spawns (npcs.ts). */
const CUSTOM: CharacterAppearance[] = [
  { height: 1.68, build: 'heavy', skinTone: 0xb07a4f, hair: 'crew', hairColor: 0x1a1a1a, top: 'singlet', topColor: 0xf2efe6, bottom: 'shorts', bottomColor: 0x2f3b4c, shoeColor: 0x3a3a3a, accessories: ['watch'] },
  { height: 1.75, build: 'normal', skinTone: 0xc68e62, hair: 'short', hairColor: 0x111111, top: 'shirt', topColor: 0x1f2a44, topAccent: 0xffffff, bottom: 'jeans', bottomColor: 0x25324a, accessories: ['goldChain'] },
];

function check(a: CharacterAppearance): void {
  const { geometry: g, proportions: p } = buildCharacterGeometry(a);
  const n = g.getAttribute('position').count;
  expect(n).toBeGreaterThan(300);
  for (const name of ['normal', 'color', 'accent', 'mat', 'ao', 'skinIndex', 'skinWeight', 'hullNormal', 'face']) {
    expect(g.getAttribute(name).count, name).toBe(n);
  }
  const skin = g.getAttribute('skinIndex').array;
  expect(max(skin)).toBeLessThan(SKIN_BONES.length);
  const idx = g.index!.array;
  expect(max(idx)).toBeLessThan(n);
  const pos = g.getAttribute('position');
  let top = -Infinity;
  let bottom = Infinity;
  let broken = 0;
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) broken++;
    top = Math.max(top, pos.getY(i));
    bottom = Math.min(bottom, pos.getY(i));
  }
  expect(broken).toBe(0);
  expect(bottom).toBeGreaterThan(-0.02);
  expect(bottom).toBeLessThan(0.03);
  expect(top).toBeGreaterThan(p.H * 0.95);
  expect(top).toBeLessThan(p.H * 1.12);
}

describe('shared looks', () => {
  it('gives everyone in the same clothes one mesh, and frees it with the last of them', () => {
    const look = { ...PRESETS.debtor, detail: 0.6 };
    const a = acquireLook(look).geometry;
    expect(acquireLook(look).geometry).toBe(a);
    let freed = 0;
    a.addEventListener('dispose', () => freed++);
    releaseLook(look);
    expect(freed).toBe(0);
    releaseLook(look);
    expect(freed).toBe(1);
    expect(acquireLook(look).geometry).toBe(a);
  });
});

describe('look', () => {
  it('builds every preset', () => {
    for (const look of Object.values(PRESETS)) check(look);
  });

  it('builds the custom narrative looks', () => {
    for (const look of CUSTOM) check(look);
  });

  it('builds every hair, top, bottom and accessory', () => {
    const base = PRESETS.debtor;
    for (const hair of HAIR) check({ ...base, hair });
    for (const top of TOPS) check({ ...base, top });
    for (const top of TOPS) check({ ...base, top, topAccent: 0x808080 });
    for (const bottom of BOTTOMS) check({ ...base, bottom });
    check({ ...base, accessories: ACCESSORIES });
    check({ ...base, female: true, build: 'heavy' });
    for (const build of ['slim', 'normal', 'heavy', 'muscular'] as const) check({ ...base, build });
  });

  it('random looks are valid', () => {
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) check(randomLook(rng));
  });
});

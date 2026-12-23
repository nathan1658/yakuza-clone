/** Named character looks and the random civilian generator. */
import type { Accessory, AppearancePreset, BottomStyle, HairStyle, TopStyle } from '../../core/types';
import type { Look } from './body';

type Named = Exclude<AppearancePreset, 'pedestrian'>;

export const PRESETS: Record<Named, Look> = {
  hoNam: {
    face: { jaw: 0.95, cheekbones: 1.25, cheeks: 0.8, nose: 1.05, noseWidth: 0.92, eyes: 1.04, brows: 1.1, frown: 0.06 },
    height: 1.78, build: 'slim', skinTone: 0xd09a70, hair: 'long', hairColor: 0x0d0d0f,
    top: 'shirt', topColor: 0x151515, topAccent: 0xe8e8e8, bottom: 'jeans', bottomColor: 0x2e4a6e, shoeColor: 0x1a1a1a,
  },
  chicken: {
    face: { width: 0.98, jaw: 0.98, chin: 1.03, cheekbones: 1.15, nose: 1.1, eyes: 1.05, tilt: 0.02, lips: 1.12 },
    height: 1.75, build: 'normal', skinTone: 0xc68e62, hair: 'spiky', hairColor: 0xe8d27a,
    top: 'hawaiian', topColor: 0xd8342a, topAccent: 0xf2d23c, bottom: 'slacks', bottomColor: 0xcfc6a8, shoeColor: 0x6a4a2a,
    accessories: ['goldChain', 'earring'],
  },
  crow: {
    face: { width: 1.03, jaw: 1.12, chin: 1.05, cheekbones: 1.3, cheeks: 0.7, nose: 1.12, noseWidth: 1.08, eyes: 0.9, brows: 1.3, frown: 0.16, age: 0.35, hair: 'goatee', scar: true },
    height: 1.88, build: 'muscular', skinTone: 0xb98258, hair: 'slick', hairColor: 0x0a0a0a,
    top: 'leather', topColor: 0x121212, topAccent: 0xa01818, bottom: 'slacks', bottomColor: 0x1a1a1a, shoeColor: 0x0e0e0e,
    accessories: ['sunglasses', 'goldChain', 'cigarette', 'tattooArms'],
  },
  tsGoonA: {
    face: { jaw: 1.1, nose: 1.02, noseWidth: 1.15, eyes: 0.86, brows: 1.25, frown: 0.14, hair: 'stubble' },
    height: 1.76, build: 'muscular', skinTone: 0xb07a4f, hair: 'crew', hairColor: 0x151515,
    top: 'tank', topColor: 0x1c1c1c, bottom: 'jeans', bottomColor: 0x33475e, accessories: ['tattooArms'],
  },
  tsGoonB: {
    face: { width: 1.02, cheeks: 1.4, nose: 0.92, noseWidth: 1.15, eyes: 0.92, tilt: -0.02, lips: 1.1, hair: 'moustache' },
    height: 1.73, build: 'normal', skinTone: 0xc68e62, hair: 'short', hairColor: 0x1a1410,
    top: 'hawaiian', topColor: 0x2a6a8a, topAccent: 0xe0b040, bottom: 'slacks', bottomColor: 0x2a2a2a, accessories: ['goldChain'],
  },
  tsGoonC: {
    face: { width: 0.96, jaw: 0.9, cheeks: 0.6, cheekbones: 1.3, nose: 0.95, eyes: 0.95, tilt: 0.12, frown: 0.12 },
    height: 1.72, build: 'slim', skinTone: 0xd6a07a, hair: 'spiky', hairColor: 0x121212,
    top: 'tshirt', topColor: 0x7a1d1d, bottom: 'jeans', bottomColor: 0x3a4a5a, accessories: ['headband'],
  },
  tsGoonD: {
    face: { jaw: 1.14, cheeks: 1.9, nose: 1.05, noseWidth: 1.25, eyes: 0.84, brows: 1.2, frown: 0.1, lips: 1.15 },
    height: 1.8, build: 'heavy', skinTone: 0xb98258, hair: 'short', hairColor: 0xd8c48a,
    top: 'vest', topColor: 0x2d2d2d, topAccent: 0xd0d0d0, bottom: 'jeans', bottomColor: 0x223344, accessories: ['earring', 'cigarette'],
  },
  tsLieutenant: {
    face: { width: 1.04, jaw: 1.16, cheeks: 1.5, nose: 1.1, noseWidth: 1.12, eyes: 0.86, brows: 1.3, frown: 0.14, age: 0.45 },
    height: 1.86, build: 'heavy', skinTone: 0xc08a60, hair: 'slick', hairColor: 0x101010,
    top: 'suit', topColor: 0x2a2a30, topAccent: 0xd0d0d0, tie: 0x5a1010, bottom: 'slacks', bottomColor: 0x2a2a30, shoeColor: 0x0e0e0e,
    accessories: ['sunglasses', 'watch'],
  },
  tsKnife: {
    face: { width: 0.95, jaw: 0.88, chin: 1.04, cheeks: 0.4, cheekbones: 1.4, nose: 1.12, noseWidth: 0.88, eyes: 0.88, tilt: 0.12, frown: 0.18, hair: 'stubble', scar: true },
    height: 1.74, build: 'slim', skinTone: 0xb98258, hair: 'short', hairColor: 0x101010,
    top: 'jacket', topColor: 0x5a1414, topAccent: 0x141414, bottom: 'jeans', bottomColor: 0x1c1f26, shoeColor: 0xe8e8e0,
    accessories: ['cap', 'cigarette'],
  },
  tsBruiser: {
    face: { width: 1.05, jaw: 1.2, chin: 1.06, nose: 1.08, noseWidth: 1.3, eyes: 0.8, brows: 1.35, frown: 0.18, lips: 1.1, age: 0.3, hair: 'beard' },
    height: 1.96, build: 'muscular', skinTone: 0xa8734a, hair: 'bald', hairColor: 0x202020,
    top: 'tank', topColor: 0xd8d4c8, bottom: 'slacks', bottomColor: 0x20242c, shoeColor: 0x0e0e0e,
    accessories: ['tattooArms', 'goldChain'],
  },
  fai: {
    face: { width: 0.95, jaw: 0.88, chin: 0.97, cheeks: 0.7, nose: 1.08, noseWidth: 0.86, eyes: 0.94, tilt: 0.1, brows: 0.75, lips: 0.85 },
    height: 1.77, build: 'slim', skinTone: 0xe0b08a, hair: 'slick', hairColor: 0x1a1412,
    top: 'suit', topColor: 0x8d93a0, topAccent: 0x5b1f6e, bottom: 'slacks', bottomColor: 0x8d93a0, shoeColor: 0x3a2018,
    accessories: ['glasses', 'watch'],
  },
  daiLoB: {
    face: { width: 1.05, jaw: 1.12, cheeks: 2.1, nose: 1.02, noseWidth: 1.2, eyes: 0.9, brows: 1.25, age: 0.65, hair: 'moustache' },
    height: 1.74, build: 'heavy', skinTone: 0xc68e62, hair: 'slick', hairColor: 0x3a3a3c,
    top: 'suit', topColor: 0xa8845a, topAccent: 0x1c1c1c, bottom: 'slacks', bottomColor: 0x262220, shoeColor: 0x1a120c,
    accessories: ['goldChain', 'watch'],
  },
  director: {
    face: { jaw: 0.96, cheeks: 1.2, nose: 1.15, noseWidth: 1.1, eyes: 1, age: 0.4, hair: 'beard' },
    height: 1.7, build: 'normal', skinTone: 0xd09a70, hair: 'long', hairColor: 0x2a2220,
    top: 'vest', topColor: 0x6e6a48, topAccent: 0xe8e8e0, bottom: 'jeans', bottomColor: 0x3a4a5a, shoeColor: 0x5a4030,
    accessories: ['glasses', 'cap'],
  },
  singer: {
    face: { width: 0.97, jaw: 0.94, cheekbones: 1.2, nose: 0.92, noseWidth: 0.88, eyes: 1.14, tilt: 0.1, lips: 1.25, lipstick: 0xb01838 },
    height: 1.66, build: 'slim', female: true, skinTone: 0xe6b894, hair: 'perm', hairColor: 0x3a1c14,
    top: 'jacket', topColor: 0xb0246a, topAccent: 0x1a1a1a, bottom: 'skirt', bottomColor: 0x18181c, shoeColor: 0xb0246a,
    accessories: ['earring'],
  },
  vendorAuntie: {
    face: { width: 1.04, jaw: 1.06, cheeks: 2.2, nose: 0.95, noseWidth: 1.15, eyes: 0.92, tilt: 0.01, age: 0.6 },
    height: 1.56, build: 'heavy', female: true, skinTone: 0xd6a07a, hair: 'perm', hairColor: 0x2a2018,
    top: 'apron', under: 'tshirt', topColor: 0x6f8fb0, topAccent: 0xc86a7a, bottom: 'slacks', bottomColor: 0x3a3a44, shoeColor: 0x2a2a2a,
  },
  chaChaanTengBoss: {
    face: { width: 1.04, jaw: 1.1, cheeks: 2.2, nose: 1, noseWidth: 1.25, eyes: 0.88, age: 0.5, hair: 'stubble' },
    height: 1.7, build: 'heavy', skinTone: 0xc68e62, hair: 'crew', hairColor: 0x1a1a1a,
    top: 'apron', under: 'singlet', topColor: 0xe0dcd0, topAccent: 0xf2f2f2, bottom: 'slacks', bottomColor: 0x2e2e2e,
    accessories: ['watch'],
  },
  newsstandUncle: {
    face: { jaw: 0.94, cheeks: 0.3, cheekbones: 1.3, nose: 1.08, noseWidth: 1.1, eyes: 0.86, tilt: -0.04, brows: 1.3, age: 0.95 },
    height: 1.66, build: 'slim', skinTone: 0xc08a60, hair: 'short', hairColor: 0x8a8a8a,
    top: 'shirt', topColor: 0x9aa38a, bottom: 'slacks', bottomColor: 0x4a4238, shoeColor: 0x3a2a20, accessories: ['glasses', 'cap'],
  },
  fishermanUncle: {
    face: { jaw: 0.96, cheeks: 0.2, cheekbones: 1.4, nose: 1.1, noseWidth: 1.15, eyes: 0.84, tilt: -0.05, brows: 1.2, age: 1, hair: 'goatee' },
    height: 1.64, build: 'slim', skinTone: 0xb07a52, hair: 'bald', hairColor: 0x9a9a9a,
    top: 'singlet', topColor: 0xefefe8, bottom: 'shorts', bottomColor: 0x4a5a6a, shoeColor: 0x3a2a20,
  },
  debtor: {
    face: { width: 0.97, jaw: 0.92, chin: 0.94, cheeks: 0.7, nose: 1.02, eyes: 1.02, tilt: -0.05, frown: -0.12, age: 0.3 },
    height: 1.7, build: 'slim', skinTone: 0xd0a07a, hair: 'short', hairColor: 0x1c1a18,
    top: 'shirt', topColor: 0x8c8466, bottom: 'slacks', bottomColor: 0x3d3a33, shoeColor: 0x2a2520,
  },
  pagerOwner: {
    face: { width: 0.98, jaw: 0.94, cheeks: 1.2, nose: 0.88, noseWidth: 0.9, eyes: 1.2, tilt: 0.05, lips: 1.05 },
    height: 1.62, build: 'slim', female: true, skinTone: 0xe0b08a, hair: 'long', hairColor: 0x1e1612,
    top: 'jacket', topColor: 0x4a6fa5, topAccent: 0xf0f0f0, bottom: 'skirt', bottomColor: 0x1a1a1a, shoeColor: 0x1a1a1a,
    accessories: ['earring'],
  },
  laundryLady: {
    face: { width: 1, jaw: 0.98, cheeks: 1.5, cheekbones: 1.15, nose: 0.94, noseWidth: 1.02, eyes: 1, tilt: 0.06, brows: 0.9, lips: 1.1, lipstick: 0xa83848, age: 0.5 },
    height: 1.59, build: 'normal', female: true, skinTone: 0xdca880, hair: 'bun', hairColor: 0x241c18,
    top: 'apron', under: 'shirt', topColor: 0x3f7f78, topAccent: 0xf0d8c8, bottom: 'slacks', bottomColor: 0x2c3040, shoeColor: 0x7a2a34,
    accessories: ['earring', 'watch'],
  },
  laundryMan: {
    face: { width: 1.01, jaw: 0.96, cheeks: 1.6, nose: 1.06, noseWidth: 1.18, eyes: 0.9, tilt: -0.06, brows: 1.1, frown: -0.1, age: 0.65, hair: 'moustache' },
    height: 1.67, build: 'normal', skinTone: 0xcb966a, hair: 'slick', hairColor: 0x2c2826,
    top: 'shirt', topColor: 0xb8c8d8, topAccent: 0xf0f0ec, bottom: 'slacks', bottomColor: 0x5a5046, shoeColor: 0xf0ece0,
    accessories: ['glasses', 'watch'],
  },
  diceDealer: {
    face: { width: 0.96, jaw: 0.9, chin: 0.95, cheeks: 0.5, cheekbones: 1.3, nose: 1.14, noseWidth: 0.9, eyes: 0.86, tilt: 0.12, brows: 0.9, lips: 0.85, age: 0.4, hair: 'moustache' },
    height: 1.71, build: 'slim', skinTone: 0xcc9468, hair: 'slick', hairColor: 0x100e0c,
    top: 'suit', topColor: 0x6a4a2c, topAccent: 0x1f5a4a, bottom: 'slacks', bottomColor: 0x4a3420, shoeColor: 0xe8e0cc,
    accessories: ['goldChain', 'sunglasses', 'watch'],
  },
  photographer: {
    face: { width: 0.97, jaw: 0.93, cheeks: 0.9, nose: 1.02, noseWidth: 0.98, eyes: 1.12, brows: 1.05, frown: -0.08, hair: 'stubble' },
    height: 1.74, build: 'slim', skinTone: 0xd6a278, hair: 'perm', hairColor: 0x1a1512,
    top: 'vest', topColor: 0x8a8460, topAccent: 0x26303c, bottom: 'jeans', bottomColor: 0x40566e, shoeColor: 0xe0dcd0,
    accessories: ['glasses'],
  },
  promoter: {
    face: { width: 1.08, jaw: 1.14, cheeks: 2.5, nose: 1.02, noseWidth: 1.3, eyes: 0.86, brows: 1.15, lips: 1.15, age: 0.45, hair: 'moustache' },
    height: 1.72, build: 'heavy', skinTone: 0xc88e60, hair: 'crew', hairColor: 0x181412,
    top: 'hawaiian', topColor: 0x14306a, topAccent: 0xf0a030, bottom: 'slacks', bottomColor: 0xd8d0b8, shoeColor: 0x7a4a24,
    accessories: ['goldChain', 'cigarette', 'watch'],
  },
  boxerA: {
    face: { width: 0.99, jaw: 1.06, chin: 1.02, cheeks: 0.5, cheekbones: 1.2, nose: 0.94, noseWidth: 1.3, eyes: 0.86, brows: 1.15, frown: 0.12 },
    height: 1.74, build: 'muscular', skinTone: 0xb67e52, hair: 'crew', hairColor: 0x141210,
    top: 'bare', topColor: 0xb67e52, bottom: 'shorts', bottomColor: 0x1c3f8a, shoeColor: 0xe8e4d8, accessories: ['wraps'],
  },
  boxerB: {
    face: { width: 1.03, jaw: 1.1, cheeks: 1.1, nose: 0.98, noseWidth: 1.35, eyes: 0.9, brows: 1.2, frown: 0.1, lips: 1.1, hair: 'stubble' },
    height: 1.78, build: 'normal', skinTone: 0xc48c60, hair: 'short', hairColor: 0x0e0c0c,
    top: 'bare', topColor: 0xc48c60, bottom: 'shorts', bottomColor: 0x1f6a3c, shoeColor: 0x1a1a1a, accessories: ['wraps', 'tattooArms'],
  },
  thaiBoxer: {
    face: { width: 0.98, jaw: 1.05, chin: 1.03, cheeks: 0.2, cheekbones: 1.5, nose: 1, noseWidth: 1.3, eyes: 0.88, tilt: 0.02, brows: 1.3, frown: 0.18, lips: 1.15, age: 0.2, scar: true },
    height: 1.81, build: 'muscular', skinTone: 0x8c5a38, hair: 'crew', hairColor: 0x0a0a0a,
    top: 'bare', topColor: 0x8c5a38, bottom: 'shorts', bottomColor: 0xa81c24, shoeColor: 0x8c5a38, accessories: ['wraps', 'headband', 'tattooArms'],
  },
};

type Rng = () => number;

const pick = <T>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length) % xs.length];

const SKIN = [0xe0b08a, 0xd6a07a, 0xd09a70, 0xc68e62, 0xb98258, 0xb07a4f] as const;
const HAIR_COLORS = [0x0d0d0f, 0x151210, 0x1e1612, 0x2a2018, 0x3a2a1c, 0x6a6a6a] as const;
const CLOTH = [0xe8e8e0, 0x2a2a2a, 0x3a4a6a, 0x6a2a2a, 0x2f5a3a, 0x8a7a5a, 0x5a5a6a, 0xa8b8c8, 0xc8a878, 0x4a3a5a, 0x7a8a9a] as const;
const DENIM = [0x2e4a6e, 0x3a4a5a, 0x223344, 0x2a2a2a, 0x4a4238, 0x5a5448, 0x1e1e24] as const;
const TIES = [0x5a1010, 0x1c2c54, 0x2a4a34, 0x6a5a20, 0x3a1c44] as const;
const SHOES = [0x1a1a1a, 0x3a2a20, 0xe8e8e0, 0x2a2a2a, 0x5a4030] as const;

interface Wardrobe {
  hair: readonly HairStyle[];
  top: readonly TopStyle[];
  bottom: readonly BottomStyle[];
  height: readonly [number, number];
}

const MEN: Wardrobe = {
  hair: ['short', 'short', 'crew', 'slick', 'bald', 'spiky'],
  top: ['tshirt', 'tshirt', 'shirt', 'shirt', 'jacket', 'singlet', 'suit', 'vest'],
  bottom: ['jeans', 'slacks', 'slacks', 'shorts'],
  height: [1.62, 1.82],
};

const WOMEN: Wardrobe = {
  hair: ['long', 'long', 'bun', 'perm', 'short'],
  top: ['tshirt', 'shirt', 'jacket', 'vest'],
  bottom: ['jeans', 'slacks', 'skirt', 'skirt'],
  height: [1.52, 1.68],
};

const BUILDS = ['slim', 'slim', 'normal', 'normal', 'normal', 'heavy'] as const;
const EXTRAS: readonly (readonly [Accessory, number])[] = [['glasses', 0.15], ['watch', 0.3], ['cap', 0.1], ['cigarette', 0.05]];

/** An everyday face, a little off the average every way. */
function randomFace(rng: Rng, female: boolean): Look['face'] {
  const around = (by: number) => 1 + (rng() - 0.5) * 2 * by;
  const old = rng() < 0.3 ? 0.4 + rng() * 0.6 : 0;
  const beard = !female && rng() < 0.3;
  return {
    width: around(0.05), jaw: around(0.1), chin: around(0.04), cheeks: around(0.8), cheekbones: around(0.4), nose: around(0.12), noseWidth: around(0.18),
    eyes: around(0.1), tilt: 0.04 + (rng() - 0.5) * 0.16, brows: around(0.3), lips: around(0.2), age: old,
    ...(beard ? { hair: rng() < 0.5 ? 'stubble' as const : 'moustache' as const } : {}),
    ...(female && rng() < 0.4 ? { lipstick: 0xa02838 } : {}),
  };
}

export function randomLook(rng: Rng = Math.random): Look {
  const female = rng() < 0.45;
  const w = female ? WOMEN : MEN;
  const top = pick(rng, w.top);
  const open = top === 'jacket' || top === 'vest' || top === 'suit';
  return {
    height: w.height[0] + rng() * (w.height[1] - w.height[0]),
    build: pick(rng, BUILDS),
    female,
    skinTone: pick(rng, SKIN),
    hair: pick(rng, w.hair),
    hairColor: pick(rng, HAIR_COLORS),
    top,
    topColor: pick(rng, CLOTH),
    topAccent: open ? pick(rng, CLOTH) : undefined,
    bottom: pick(rng, w.bottom),
    bottomColor: pick(rng, DENIM),
    shoeColor: pick(rng, SHOES),
    accessories: EXTRAS.filter(([, p]) => rng() < p).map(([a]) => a),
    face: randomFace(rng, female),
    ...(top === 'suit' && rng() < 0.6 ? { tie: pick(rng, TIES) } : {}),
  };
}

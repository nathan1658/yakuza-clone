/**
 * What a face does by itself: blinks, glances about, moves its lips while it
 * speaks, and takes the mood of what the body is doing (a blow, a shout, a
 * laugh). Pure numbers; the rig hands them to the character shader.
 */
import { damp } from '../../core/math';

export type Mood = 'calm' | 'stern' | 'shout' | 'pain' | 'smile' | 'fear' | 'smirk' | 'out' | 'sing';

/** Jaw angle (radians), lids (0 open .. 1 shut), brows (-1 knitted .. 1 raised), mouth corners (-1 .. 1). */
type Hold = readonly [jaw: number, lids: number, brows: number, corners: number];

const MOODS: Readonly<Record<Mood, Hold>> = {
  calm: [0, 0.06, 0, 0.15],
  stern: [0, 0.16, -0.85, -0.3],
  shout: [0.17, 0.12, -1, -0.15],
  pain: [0.1, 0.78, -0.9, -0.7],
  smile: [0.03, 0.2, 0.3, 1],
  smirk: [0.01, 0.24, 0.15, 0.7],
  fear: [0.08, -0.12, 1, -0.6],
  out: [0.09, 1, 0.1, -0.3],
  sing: [0.06, 0.35, 0.6, 0.35],
};

const MOOD_OF: Readonly<Record<string, Mood>> = {
  combatIdle: 'stern', combatWalkF: 'stern', combatWalkB: 'stern', combatWalkL: 'stern', combatWalkR: 'stern', guard: 'stern', wcIdle: 'stern', hgIdle: 'stern',
  dodgeF: 'stern', dodgeB: 'stern', dodgeL: 'stern', dodgeR: 'stern', kipUp: 'stern', getUp: 'stern', parry: 'shout', talkAngry: 'stern', point: 'stern', crossArms: 'stern',
  hitLight: 'pain', hitHeavy: 'pain', hitBack: 'pain', stagger: 'pain', knockdown: 'pain', downed: 'pain', grabbed: 'pain', thrown: 'pain', guardHit: 'pain', sitGround: 'pain',
  ko: 'out', cower: 'fear', flee: 'fear', cheer: 'smile', victory: 'smile', bow: 'calm', taunt: 'smirk', sing: 'sing',
};

/** The mood a clip is played in; a clip that strikes a blow is shouted through. */
export function moodOf(clip: string, strikes: boolean): Mood {
  return MOOD_OF[clip] ?? (strikes ? 'shout' : 'calm');
}

const BLINK_SEC = 0.17;
/** Syllables a second: Cantonese keeps an even, quick beat. */
const SYLLABLES = 5.2;

export class FaceAnimator {
  jaw = 0;
  lids = 0;
  brows = 0;
  corners = 0;
  gazeX = 0;
  gazeY = 0;
  private readonly held: [number, number, number, number] = [0, 0, 0, 0];
  private nextBlink: number;
  private blink = -1;
  private nextGlance = 0;
  private glanceX = 0;
  private glanceY = 0;
  private speech = 0;
  private beat = 0;
  private stress = 1;

  constructor(private readonly rng: () => number = Math.random) {
    this.nextBlink = 0.5 + rng() * 4;
  }

  /** Lips move for this many seconds (0: they stop). */
  speak(seconds: number): void {
    this.speech = Math.max(0, seconds);
  }

  get speaking(): boolean {
    return this.speech > 0;
  }

  update(dt: number, mood: Mood): void {
    const to = MOODS[mood];
    // A blow shows at once; a smile takes a moment.
    const rate = mood === 'pain' || mood === 'shout' ? 26 : 9;
    for (let i = 0; i < 4; i++) this.held[i] = damp(this.held[i], to[i], rate, dt);
    [this.jaw, this.lids, this.brows, this.corners] = this.held;
    if (mood !== 'out') this.blinks(dt);
    this.glances(dt, mood);
    this.lips(dt, mood);
  }

  private blinks(dt: number): void {
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.blink = 0;
      // Now and then twice in a row.
      this.nextBlink = this.rng() < 0.15 ? 0.3 : 1.8 + this.rng() * 3.6;
    }
    if (this.blink < 0) return;
    this.blink += dt / BLINK_SEC;
    if (this.blink >= 1) {
      this.blink = -1;
      return;
    }
    // Down fast, up slower.
    const shut = this.blink < 0.35 ? this.blink / 0.35 : 1 - (this.blink - 0.35) / 0.65;
    this.lids = Math.max(this.lids, Math.min(1, shut * 1.25));
  }

  private glances(dt: number, mood: Mood): void {
    this.nextGlance -= dt;
    if (this.nextGlance <= 0) {
      const away = this.rng() < 0.3;
      const spread = mood === 'fear' ? 0.4 : away ? 0.28 : 0.05;
      this.glanceX = (this.rng() - 0.5) * 2 * spread;
      this.glanceY = (this.rng() - 0.6) * spread * 0.6;
      this.nextGlance = (away ? 0.35 : 0.9) + this.rng() * (mood === 'fear' ? 0.4 : 1.8);
    }
    // The eye jumps, it does not glide.
    this.gazeX = damp(this.gazeX, this.glanceX, 34, dt);
    this.gazeY = damp(this.gazeY, this.glanceY, 34, dt);
  }

  private lips(dt: number, mood: Mood): void {
    if (mood === 'sing') this.speech = Math.max(this.speech, 0.1);
    if (this.speech <= 0) return;
    this.speech -= dt;
    this.beat += dt * (mood === 'sing' ? 2.4 : SYLLABLES);
    if (this.beat >= 1) {
      this.beat -= Math.floor(this.beat);
      // Every so often a breath between words.
      this.stress = this.rng() < 0.14 ? 0.1 : 0.5 + this.rng() * 0.5;
    }
    const open = Math.sin(this.beat * Math.PI) * this.stress;
    this.jaw = Math.max(this.jaw, open * (mood === 'sing' ? 0.17 : 0.115));
    this.corners += open * 0.12;
  }
}

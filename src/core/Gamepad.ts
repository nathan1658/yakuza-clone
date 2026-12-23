/**
 * Gamepads through the browser's Gamepad API, which has to be polled. Buttons
 * become InputState sources ('Pad0'…), so a pad drives actions exactly like a
 * key does; the sticks come out as vectors. Standard mapping only.
 */

/** Stick travel ignored around the centre. */
const DEAD = 0.18;
/** The left stick doubles as menu arrows past this. */
const NAV_ON = 0.6;
const NAV_OFF = 0.4;
/** Triggers are analogue. */
const TRIGGER_ON = 0.35;
/** Camera speed at full tilt, in the mouse's pixels per second. */
const LOOK_SPEED = 1150;

export type PadFamily = 'xbox' | 'playstation';

const XBOX = ['Ⓐ', 'Ⓑ', 'Ⓧ', 'Ⓨ', 'LB', 'RB', 'LT', 'RT', '⧉', '☰', 'L3', 'R3', '✚↑', '✚↓', '✚←', '✚→'] as const;
const PLAYSTATION = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'SHARE', 'OPTIONS', 'L3', 'R3', '✚↑', '✚↓', '✚←', '✚→'] as const;

export function padFamily(id: string): PadFamily {
  return /054c|sony|dualshock|dualsense|playstation/i.test(id) ? 'playstation' : 'xbox';
}

/** What is printed on the button behind a 'Pad<n>' source. */
export function padLabel(source: string, family: PadFamily): string | null {
  const m = /^Pad(\d+)$/.exec(source);
  return m ? ((family === 'playstation' ? PLAYSTATION : XBOX)[Number(m[1])] ?? null) : null;
}

/** Radial dead zone, rescaled so the stick still starts from zero. Writes into `out`. */
export function applyDeadzone(x: number, y: number, out: { x: number; y: number }): { x: number; y: number } {
  const len = Math.hypot(x, y);
  if (len <= DEAD) {
    out.x = 0;
    out.y = 0;
    return out;
  }
  const k = Math.min(1, (len - DEAD) / (1 - DEAD)) / len;
  out.x = x * k;
  out.y = y * k;
  return out;
}

interface Sink {
  press(source: string): void;
  release(source: string): void;
}

export class PadReader {
  /** Left stick: x right, y forward. */
  readonly move = { x: 0, y: 0 };
  /** Camera travel this frame, in mouse pixels. */
  readonly look = { x: 0, y: 0 };
  family: PadFamily = 'xbox';
  private readonly held = new Set<string>();
  private readonly stick = { x: 0, y: 0 };
  private pad: Gamepad | null = null;

  constructor(private readonly sink: Sink) {}

  /** Reads the pad; returns true if anything on it was touched. */
  poll(realDt: number, pads: readonly (Gamepad | null)[]): boolean {
    const pad = pads.find((p) => p && p.connected && p.buttons.length >= 10) ?? null;
    this.pad = pad;
    this.move.x = this.move.y = this.look.x = this.look.y = 0;
    if (!pad) {
      this.releaseAll();
      return false;
    }
    this.family = padFamily(pad.id);
    let used = false;
    for (let i = 0; i < pad.buttons.length && i < 16; i++) {
      const b = pad.buttons[i];
      const on = b.pressed || b.value > TRIGGER_ON;
      this.set(`Pad${i}`, on);
      used ||= on;
    }
    applyDeadzone(pad.axes[0] ?? 0, -(pad.axes[1] ?? 0), this.move);
    applyDeadzone(pad.axes[2] ?? 0, pad.axes[3] ?? 0, this.stick);
    // Squared response: fine aim near the centre, full speed at the rim.
    const len = Math.hypot(this.stick.x, this.stick.y);
    this.look.x = this.stick.x * len * LOOK_SPEED * realDt;
    this.look.y = this.stick.y * len * LOOK_SPEED * 0.7 * realDt;
    this.nav('PadUp', this.move.y);
    this.nav('PadDown', -this.move.y);
    this.nav('PadLeft', -this.move.x);
    this.nav('PadRight', this.move.x);
    return used || len > 0 || this.move.x !== 0 || this.move.y !== 0;
  }

  rumble(strong: number, weak: number, ms: number): void {
    const act = (this.pad as (Gamepad & { vibrationActuator?: GamepadHapticActuator | null }) | null)?.vibrationActuator;
    act?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {});
  }

  releaseAll(): void {
    for (const s of [...this.held]) this.set(s, false);
  }

  private nav(source: string, v: number): void {
    this.set(source, this.held.has(source) ? v > NAV_OFF : v > NAV_ON);
  }

  private set(source: string, on: boolean): void {
    if (on === this.held.has(source)) return;
    if (on) {
      this.held.add(source);
      this.sink.press(source);
    } else {
      this.held.delete(source);
      this.sink.release(source);
    }
  }
}

import { describe, expect, it } from 'vitest';
import { applyDeadzone, PadReader, padFamily, padLabel } from './Gamepad';

function pad(over: { axes?: number[]; down?: number[]; id?: string } = {}): Gamepad {
  const down = new Set(over.down ?? []);
  return {
    id: over.id ?? 'Xbox Wireless Controller', connected: true, axes: over.axes ?? [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.has(i), value: down.has(i) ? 1 : 0, touched: false })),
  } as unknown as Gamepad;
}

function reader() {
  const log: string[] = [];
  return { log, r: new PadReader({ press: (s) => log.push(`+${s}`), release: (s) => log.push(`-${s}`) }) };
}

describe('PadReader', () => {
  it('turns buttons into press and release edges, once each', () => {
    const { log, r } = reader();
    expect(r.poll(1 / 60, [null, pad({ down: [2] })])).toBe(true);
    r.poll(1 / 60, [pad({ down: [2] })]);
    r.poll(1 / 60, [pad()]);
    expect(log).toEqual(['+Pad2', '-Pad2']);
  });

  it('a stick at rest is not input; pushed, it moves and walks menus with hysteresis', () => {
    const { log, r } = reader();
    expect(r.poll(1 / 60, [pad({ axes: [0.1, -0.05, 0, 0] })])).toBe(false);
    expect(r.move).toEqual({ x: 0, y: 0 });
    r.poll(1 / 60, [pad({ axes: [0, -1, 0, 0] })]);
    expect(r.move.y).toBeCloseTo(1);
    r.poll(1 / 60, [pad({ axes: [0, -0.6, 0, 0] })]);
    expect(log).toEqual(['+PadUp']);
    r.poll(1 / 60, [pad()]);
    expect(log).toEqual(['+PadUp', '-PadUp']);
  });

  it('pulling the plug lets go of everything', () => {
    const { log, r } = reader();
    r.poll(1 / 60, [pad({ down: [4], axes: [1, 0, 0, 0] })]);
    expect(r.poll(1 / 60, [null, null])).toBe(false);
    expect(log.filter((s) => s.startsWith('-')).sort()).toEqual(['-Pad4', '-PadRight']);
    expect(r.move).toEqual({ x: 0, y: 0 });
  });

  it('the camera stick scales with frame time', () => {
    const { r } = reader();
    r.poll(1 / 60, [pad({ axes: [0, 0, 1, 0] })]);
    const x = r.look.x;
    r.poll(1 / 30, [pad({ axes: [0, 0, 1, 0] })]);
    expect(r.look.x).toBeCloseTo(x * 2);
  });

  it('names buttons the way they are printed on the pad', () => {
    expect(padFamily('DualSense Wireless Controller (Vendor: 054c)')).toBe('playstation');
    expect(padLabel('Pad0', 'playstation')).toBe('✕');
    expect(padLabel('Pad0', 'xbox')).toBe('Ⓐ');
    expect(padLabel('KeyJ', 'xbox')).toBeNull();
    const v = applyDeadzone(3, 4, { x: 0, y: 0 });
    expect(v.x).toBeCloseTo(0.6);
    expect(v.y).toBeCloseTo(0.8);
  });
});

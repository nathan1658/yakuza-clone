import { describe, expect, it } from 'vitest';
import { sanitise, Settings, SETTINGS_DEFAULTS } from './Settings';

function memory(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) };
}

describe('Settings', () => {
  it('persists changes and tells listeners once per real change', () => {
    const m = memory();
    const s = new Settings(m);
    const seen: string[] = [];
    const off = s.onChange((k) => seen.push(k));
    s.set('difficulty', 'hard');
    s.set('difficulty', 'hard');
    s.set('sensitivity', 1.5);
    off();
    s.set('invertY', true);
    expect(seen).toEqual(['difficulty', 'sensitivity']);
    const again = new Settings(m);
    expect([again.get('difficulty'), again.get('sensitivity'), again.get('invertY')]).toEqual(['hard', 1.5, true]);
  });

  it('puts nonsense back to defaults and clamps ranges', () => {
    expect(sanitise(null)).toEqual(SETTINGS_DEFAULTS);
    expect(sanitise({ difficulty: 'brutal', quality: 3, sensitivity: 99, shake: 'yes' })).toEqual({ ...SETTINGS_DEFAULTS, sensitivity: 2.5 });
    expect(new Settings(memory({ 'yakuza-cwb-settings': '{broken' })).get('quality')).toBe('high');
  });

  it('works without storage at all', () => {
    const s = new Settings(null);
    s.set('shake', false);
    expect(s.get('shake')).toBe(false);
  });
});

/** Player preferences in localStorage, apart from the save game: they survive a new game. */
import type { Difficulty, GameSettings, ISettings, Quality } from './types';

const KEY = 'yakuza-cwb-settings';

export const SETTINGS_DEFAULTS: Readonly<GameSettings> = {
  sensitivity: 1,
  invertY: false,
  sprintToggle: false,
  difficulty: 'normal',
  quality: 'high',
  shake: true,
  vibration: true,
};

export const SENSITIVITY_RANGE: readonly [number, number] = [0.3, 2.5];
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard'];
export const QUALITIES: readonly Quality[] = ['low', 'medium', 'high'];

/** Whatever was stored, with every field that isn't sane put back to its default. */
export function sanitise(raw: unknown): GameSettings {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof GameSettings, unknown>>;
  const flag = (k: 'invertY' | 'sprintToggle' | 'shake' | 'vibration'): boolean =>
    typeof d[k] === 'boolean' ? (d[k] as boolean) : SETTINGS_DEFAULTS[k];
  const s = typeof d.sensitivity === 'number' && Number.isFinite(d.sensitivity) ? d.sensitivity : SETTINGS_DEFAULTS.sensitivity;
  return {
    sensitivity: Math.min(SENSITIVITY_RANGE[1], Math.max(SENSITIVITY_RANGE[0], s)),
    invertY: flag('invertY'),
    sprintToggle: flag('sprintToggle'),
    difficulty: DIFFICULTIES.includes(d.difficulty as Difficulty) ? (d.difficulty as Difficulty) : SETTINGS_DEFAULTS.difficulty,
    quality: QUALITIES.includes(d.quality as Quality) ? (d.quality as Quality) : SETTINGS_DEFAULTS.quality,
    shake: flag('shake'),
    vibration: flag('vibration'),
  };
}

export class Settings implements ISettings {
  private readonly values: GameSettings;
  private readonly listeners = new Set<(key: keyof GameSettings) => void>();

  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeStorage()) {
    this.values = sanitise(read(this.storage));
  }

  get<K extends keyof GameSettings>(key: K): GameSettings[K] {
    return this.values[key];
  }

  set<K extends keyof GameSettings>(key: K, value: GameSettings[K]): void {
    const next = sanitise({ ...this.values, [key]: value })[key];
    if (next === this.values[key]) return;
    this.values[key] = next;
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.values));
    } catch {
      // Private mode or full storage: the choice still holds for this session.
    }
    for (const fn of this.listeners) fn(key);
  }

  onChange(fn: (key: keyof GameSettings) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}

function read(storage: Pick<Storage, 'getItem'> | null): unknown {
  try {
    return JSON.parse(storage?.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

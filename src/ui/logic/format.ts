/** 1234 → 'HK$1,234'; -20 → '-HK$20'. Rounds to whole dollars. */
export function formatMoney(amount: number): string {
  const n = Math.round(amount);
  const digits = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${n < 0 ? '-' : ''}HK$${digits}`;
}

/** Signed money change: '+HK$120' / '-HK$20'. */
export function formatMoneyDelta(delta: number): string {
  return delta >= 0 ? `+${formatMoney(delta)}` : formatMoney(delta);
}

/** Seconds → 'H:MM:SS' (play time on the title / continue row). */
export function formatPlayTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/** A fight's length: 83.4 → '1:23.4'. */
export function formatFightTime(sec: number): string {
  const tenths = Math.max(0, Math.round(sec * 10));
  const m = Math.floor(tenths / 600);
  const s = ((tenths % 600) / 10).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

/** A countdown: 83 → '1:23'. */
export function clockText(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

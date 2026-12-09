import { Result } from './models';

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export const nowIso = (): string => new Date().toISOString();

export function daysAgoIso(n: number): string {
  return new Date(Date.now() - n * 86400000).toISOString();
}

export function addMonths(iso: string, months: number): string {
  const d = new Date(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return d.toISOString();
}

/** Whole months elapsed between two ISO dates. */
export function monthsBetween(fromIso: string, toIso: string): number {
  const a = new Date(fromIso);
  const b = new Date(toIso);
  let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  if (b.getDate() < a.getDate()) m--;
  return Math.max(0, m);
}

export const isToday = (iso: string): boolean =>
  new Date(iso).toDateString() === new Date().toDateString();

export const pad = (n: number, len: number): string => String(n).padStart(len, '0');

export function ok<T = void>(data?: T): Result<T> {
  return { ok: true, data };
}

export function fail<T = void>(error: string): Result<T> {
  return { ok: false, error };
}

/** yyyy-mm-dd of a date, in local time (for <input type="date">). */
export function dateInputValue(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`;
}

export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]): void {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

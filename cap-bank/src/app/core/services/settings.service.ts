import { Injectable, signal } from '@angular/core';
import { Settings } from '../models';

const KEY = 'cap_settings';

export const DEFAULT_SETTINGS: Settings = {
  bankName: 'CAP Co-operative Bank',
  branch: 'Main Branch',
  ifsc: 'CAPC0000001',
  savingsRate: 3.5,
  loanRates: { PERSONAL: 12.5, GOLD: 9.5, HOME: 8.75, VEHICLE: 10, AGRICULTURE: 7 },
  fdRates: { upTo12: 6.5, upTo36: 7, above36: 7.5 },
  minBalance: { SAVINGS: 500, CURRENT: 2000, RD: 0 },
  tellerWithdrawLimit: 50000,
};

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly state = signal<Settings>(this.load());
  readonly settings = this.state.asReadonly();

  update(next: Settings): void {
    this.state.set(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  fdRateFor(months: number): number {
    const r = this.state().fdRates;
    return months <= 12 ? r.upTo12 : months <= 36 ? r.upTo36 : r.above36;
  }

  private load(): Settings {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Settings>;
        return {
          ...DEFAULT_SETTINGS,
          ...s,
          loanRates: { ...DEFAULT_SETTINGS.loanRates, ...s.loanRates },
          fdRates: { ...DEFAULT_SETTINGS.fdRates, ...s.fdRates },
          minBalance: { ...DEFAULT_SETTINGS.minBalance, ...s.minBalance },
        };
      }
    } catch {
      /* ignore */
    }
    return DEFAULT_SETTINGS;
  }
}

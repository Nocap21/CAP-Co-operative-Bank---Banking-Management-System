import { Injectable, inject } from '@angular/core';
import { Collection } from '../collection';
import { FixedDeposit } from '../models';
import { monthsBetween, nowIso, round2, uid } from '../utils';
import { SequenceService } from './sequence.service';
import { SettingsService } from './settings.service';

@Injectable({ providedIn: 'root' })
export class DepositService {
  private seq = inject(SequenceService);
  private settings = inject(SettingsService);
  private readonly col = new Collection<FixedDeposit>('cap_fds');
  readonly items = this.col.items;

  byId(id: string | null | undefined): FixedDeposit | undefined {
    return this.col.get(id);
  }

  byMember(memberId: string): FixedDeposit[] {
    return this.items().filter((f) => f.memberId === memberId);
  }

  /** Quarterly compounding. */
  maturityAmount(principal: number, rate: number, months: number): number {
    return round2(principal * Math.pow(1 + rate / 400, (4 * months) / 12));
  }

  create(data: Omit<FixedDeposit, 'id' | 'fdNo' | 'status'>): FixedDeposit {
    return this.col.add({ ...data, id: uid(), fdNo: this.seq.fdNo(), status: 'ACTIVE' });
  }

  update(id: string, patch: Partial<FixedDeposit>): void {
    this.col.update(id, patch);
  }

  isMatured(fd: FixedDeposit, at: string = nowIso()): boolean {
    return new Date(at).getTime() >= new Date(fd.maturityDate).getTime();
  }

  /** Amount payable if closed today. Premature closure: 1% lower rate, never below savings rate. */
  payoutNow(fd: FixedDeposit): number {
    if (this.isMatured(fd)) return fd.maturityAmount;
    const months = monthsBetween(fd.startDate, nowIso());
    const rate = Math.max(fd.rate - 1, this.settings.settings().savingsRate);
    return this.maturityAmount(fd.principal, rate, months);
  }
}

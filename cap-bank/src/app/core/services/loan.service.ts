import { Injectable, inject } from '@angular/core';
import { Collection } from '../collection';
import { Installment, Loan } from '../models';
import { addMonths, nowIso, round2, uid } from '../utils';
import { SequenceService } from './sequence.service';

export type NewLoan = Omit<Loan, 'id' | 'loanNo' | 'schedule' | 'status' | 'appliedOn'>;

@Injectable({ providedIn: 'root' })
export class LoanService {
  private seq = inject(SequenceService);
  private readonly col = new Collection<Loan>('cap_loans');
  readonly items = this.col.items;

  byId(id: string | null | undefined): Loan | undefined {
    return this.col.get(id);
  }

  byMember(memberId: string): Loan[] {
    return this.items().filter((l) => l.memberId === memberId);
  }

  create(data: NewLoan, appliedOn: string = nowIso()): Loan {
    return this.col.add({ ...data, id: uid(), loanNo: this.seq.loanNo(), status: 'PENDING', appliedOn, schedule: [] });
  }

  update(id: string, patch: Partial<Loan>): void {
    this.col.update(id, patch);
  }

  // ----- maths -----

  calcEmi(principal: number, annualRate: number, months: number): number {
    if (principal <= 0 || months <= 0) return 0;
    const r = annualRate / 12 / 100;
    if (r === 0) return round2(principal / months);
    const f = Math.pow(1 + r, months);
    return round2((principal * r * f) / (f - 1));
  }

  buildSchedule(principal: number, annualRate: number, months: number, startIso: string): Installment[] {
    const r = annualRate / 12 / 100;
    const emi = this.calcEmi(principal, annualRate, months);
    const out: Installment[] = [];
    let bal = principal;
    for (let i = 1; i <= months; i++) {
      const interest = round2(bal * r);
      let prin = round2(emi - interest);
      if (i === months) prin = round2(bal);
      bal = round2(bal - prin);
      out.push({
        no: i,
        dueDate: addMonths(startIso, i),
        emi: round2(prin + interest),
        principal: prin,
        interest,
        balance: Math.max(0, bal),
        paid: false,
      });
    }
    return out;
  }

  // ----- helpers on a loan -----

  nextDue(loan: Loan): Installment | undefined {
    return loan.schedule.find((i) => !i.paid);
  }

  outstanding(loan: Loan): number {
    if (loan.status !== 'ACTIVE') return 0;
    return round2(loan.schedule.filter((i) => !i.paid).reduce((s, i) => s + i.principal, 0));
  }

  overdue(loan: Loan): Installment[] {
    if (loan.status !== 'ACTIVE') return [];
    const now = Date.now();
    return loan.schedule.filter((i) => !i.paid && new Date(i.dueDate).getTime() < now);
  }
}

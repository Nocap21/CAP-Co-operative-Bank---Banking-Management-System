import { Injectable } from '@angular/core';
import { pad } from '../utils';

const KEY = 'cap_seq';

/** Generates running numbers: member, account, loan, FD and transaction references. */
@Injectable({ providedIn: 'root' })
export class SequenceService {
  private next(name: string): number {
    let all: Record<string, number> = {};
    try {
      all = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    } catch {
      /* ignore */
    }
    all[name] = (all[name] ?? 0) + 1;
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      /* ignore */
    }
    return all[name];
  }

  memberNo(): string {
    return 'CAP' + pad(this.next('member'), 5);
  }
  accountNo(): string {
    return '1001' + pad(this.next('account'), 8);
  }
  loanNo(): string {
    return 'LN' + pad(this.next('loan'), 6);
  }
  fdNo(): string {
    return 'FD' + pad(this.next('fd'), 6);
  }
  txnRef(): string {
    return 'TXN' + pad(this.next('txn'), 8);
  }
}

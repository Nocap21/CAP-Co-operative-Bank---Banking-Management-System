import { Injectable, inject } from '@angular/core';
import { Collection } from '../collection';
import { Account, AccountStatus, AccountType } from '../models';
import { nowIso, uid } from '../utils';
import { SequenceService } from './sequence.service';

@Injectable({ providedIn: 'root' })
export class AccountService {
  private seq = inject(SequenceService);
  private readonly col = new Collection<Account>('cap_accounts');
  readonly items = this.col.items;

  byId(id: string | null | undefined): Account | undefined {
    return this.col.get(id);
  }

  byNo(accountNo: string): Account | undefined {
    const n = accountNo.trim();
    return this.items().find((a) => a.accountNo === n);
  }

  byMember(memberId: string): Account[] {
    return this.items().filter((a) => a.memberId === memberId);
  }

  /** Accounts that can transact (not closed). */
  openFor(memberId: string): Account[] {
    return this.byMember(memberId).filter((a) => a.status === 'ACTIVE');
  }

  create(memberId: string, type: AccountType, rdInstallment?: number, openedOn: string = nowIso()): Account {
    const acc: Account = {
      id: uid(),
      accountNo: this.seq.accountNo(),
      memberId,
      type,
      balance: 0,
      status: 'ACTIVE',
      openedOn,
      ...(type === 'RD' && rdInstallment ? { rdInstallment } : {}),
    };
    return this.col.add(acc);
  }

  setStatus(id: string, status: AccountStatus): void {
    this.col.update(id, { status });
  }

  setBalance(id: string, balance: number): void {
    this.col.update(id, { balance });
  }
}

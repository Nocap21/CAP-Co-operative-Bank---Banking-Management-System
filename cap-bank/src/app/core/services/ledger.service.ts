import { Injectable, computed, inject } from '@angular/core';
import { Collection } from '../collection';
import { Result, Txn, TxnType } from '../models';
import { fail, nowIso, ok, round2, uid } from '../utils';
import { AccountService } from './account.service';
import { AuthService } from './auth.service';
import { SequenceService } from './sequence.service';
import { SettingsService } from './settings.service';

/** The general ledger: every balance change goes through here. */
@Injectable({ providedIn: 'root' })
export class LedgerService {
  private accounts = inject(AccountService);
  private auth = inject(AuthService);
  private seq = inject(SequenceService);
  private settings = inject(SettingsService);
  private readonly col = new Collection<Txn>('cap_txns');

  readonly txns = computed(() =>
    [...this.col.items()].sort((a, b) => b.date.localeCompare(a.date) || b.ref.localeCompare(a.ref)),
  );

  forAccount(accountId: string): Txn[] {
    return this.txns().filter((t) => t.accountId === accountId);
  }

  /** Low-level posting, no validation. Used by seed data and validated helpers below. */
  post(
    accountId: string,
    direction: 'CR' | 'DR',
    amount: number,
    type: TxnType,
    narration: string,
    date: string = nowIso(),
    ref: string = this.seq.txnRef(),
  ): Txn {
    const acc = this.accounts.byId(accountId)!;
    const balanceAfter = round2(acc.balance + (direction === 'CR' ? amount : -amount));
    this.accounts.setBalance(accountId, balanceAfter);
    return this.col.add({
      id: uid(),
      ref,
      date,
      accountId,
      accountNo: acc.accountNo,
      type,
      direction,
      amount: round2(amount),
      balanceAfter,
      narration,
      staffName: this.auth.currentStaff()?.name ?? 'System',
    });
  }

  credit(accountId: string, amount: number, type: TxnType, narration: string, date?: string): Result<Txn> {
    const acc = this.accounts.byId(accountId);
    if (!acc) return fail('Account not found.');
    if (!(amount > 0)) return fail('Enter an amount greater than zero.');
    if (acc.status === 'CLOSED') return fail('This account is closed.');
    return ok(this.post(accountId, 'CR', round2(amount), type, narration, date));
  }

  debit(accountId: string, amount: number, type: TxnType, narration: string): Result<Txn> {
    const acc = this.accounts.byId(accountId);
    if (!acc) return fail('Account not found.');
    if (!(amount > 0)) return fail('Enter an amount greater than zero.');
    if (acc.status === 'CLOSED') return fail('This account is closed.');
    if (acc.status === 'FROZEN') return fail('This account is frozen. Debits are not allowed.');
    const min = this.settings.settings().minBalance[acc.type];
    if (round2(acc.balance - amount) < min) {
      return fail(
        min > 0
          ? `Insufficient balance. A minimum balance of ₹${min} must be maintained.`
          : 'Insufficient balance.',
      );
    }
    return ok(this.post(accountId, 'DR', round2(amount), type, narration));
  }

  deposit(accountId: string, amount: number, narration = 'Cash deposit'): Result<Txn> {
    return this.credit(accountId, amount, 'DEPOSIT', narration || 'Cash deposit');
  }

  withdraw(accountId: string, amount: number, narration = 'Cash withdrawal'): Result<Txn> {
    const acc = this.accounts.byId(accountId);
    if (acc?.type === 'RD') return fail('Withdrawals are not allowed from a Recurring Deposit account.');
    return this.debit(accountId, amount, 'WITHDRAWAL', narration || 'Cash withdrawal');
  }

  transfer(fromId: string, toAccountNo: string, amount: number, narration = ''): Result<Txn> {
    const from = this.accounts.byId(fromId);
    const to = this.accounts.byNo(toAccountNo);
    if (!from) return fail('Source account not found.');
    if (!to) return fail('Destination account not found.');
    if (from.id === to.id) return fail('Source and destination accounts must be different.');
    if (from.type === 'RD') return fail('Transfers cannot be made from a Recurring Deposit account.');
    if (to.status === 'CLOSED') return fail('Destination account is closed.');

    const note = narration ? ` - ${narration}` : '';
    const out = this.debit(fromId, amount, 'TRANSFER', `Transfer to ${to.accountNo}${note}`);
    if (!out.ok) return out;
    this.post(to.id, 'CR', round2(amount), 'TRANSFER', `Transfer from ${from.accountNo}${note}`, out.data!.date, out.data!.ref);
    return out;
  }
}

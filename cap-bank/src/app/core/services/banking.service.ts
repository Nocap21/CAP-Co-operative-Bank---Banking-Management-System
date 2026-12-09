import { Injectable, inject } from '@angular/core';
import {
  Account, AccountStatus, AccountType, FixedDeposit, Loan, LoanType, Member, Result, Txn,
} from '../models';
import { addMonths, fail, nowIso, ok, round2 } from '../utils';
import { AccountService } from './account.service';
import { AuditService } from './audit.service';
import { AuthService } from './auth.service';
import { DepositService } from './deposit.service';
import { LedgerService } from './ledger.service';
import { LoanService } from './loan.service';
import { MemberService, NewMember } from './member.service';
import { SettingsService } from './settings.service';

export interface LoanApplication {
  memberId: string;
  accountId: string;
  type: LoanType;
  purpose: string;
  principal: number;
  tenureMonths: number;
}

export interface FdApplication {
  memberId: string;
  accountId: string;
  principal: number;
  tenureMonths: number;
}

const NOT_ALLOWED = 'Only a Branch Manager or Administrator can do this.';

/**
 * Business rules live here. Components call this service and never touch
 * the ledger or collections directly, so permission checks and audit entries
 * stay consistent.
 */
@Injectable({ providedIn: 'root' })
export class BankingService {
  private members = inject(MemberService);
  private accounts = inject(AccountService);
  private ledger = inject(LedgerService);
  private loans = inject(LoanService);
  private fds = inject(DepositService);
  private audit = inject(AuditService);
  private auth = inject(AuthService);
  private settings = inject(SettingsService);

  // ---------- Members ----------

  registerMember(data: NewMember): Result<Member> {
    const r = this.members.create(data);
    if (r.ok) this.audit.log('MEMBER_REGISTERED', `${r.data!.memberNo} - ${r.data!.name}`);
    return r;
  }

  updateMember(id: string, patch: Partial<Member>): Result {
    const r = this.members.update(id, patch);
    if (r.ok) this.audit.log('MEMBER_UPDATED', `${this.members.byId(id)?.memberNo}`);
    return r;
  }

  setMemberStatus(id: string, status: 'ACTIVE' | 'INACTIVE'): Result {
    if (!this.auth.isSupervisor()) return fail(NOT_ALLOWED);
    if (status === 'INACTIVE') {
      const busy = this.loans.byMember(id).some((l) => ['PENDING', 'APPROVED', 'ACTIVE'].includes(l.status));
      if (busy) return fail('Member has open loans and cannot be deactivated.');
    }
    this.members.update(id, { status });
    this.audit.log(status === 'ACTIVE' ? 'MEMBER_ACTIVATED' : 'MEMBER_DEACTIVATED', this.members.byId(id)?.memberNo ?? '');
    return ok();
  }

  // ---------- Accounts ----------

  openAccount(memberId: string, type: AccountType, opening: number, rdInstallment?: number): Result<Account> {
    const m = this.members.byId(memberId);
    if (!m || m.status !== 'ACTIVE') return fail('Member is not active.');
    const min = this.settings.settings().minBalance[type];
    if (type === 'RD') {
      if (!rdInstallment || rdInstallment < 100) return fail('Monthly installment must be at least ₹100.');
      if (opening < rdInstallment) return fail('The first installment must be paid when opening the account.');
    } else if (opening < min) {
      return fail(`Minimum opening deposit for this account is ₹${min}.`);
    }
    const acc = this.accounts.create(memberId, type, rdInstallment);
    if (opening > 0) this.ledger.post(acc.id, 'CR', round2(opening), 'OPENING', 'Account opening deposit');
    this.audit.log('ACCOUNT_OPENED', `${acc.accountNo} (${type}) for ${m.memberNo}`);
    return ok(this.accounts.byId(acc.id)!);
  }

  setAccountStatus(id: string, status: Extract<AccountStatus, 'ACTIVE' | 'FROZEN'>): Result {
    if (!this.auth.isSupervisor()) return fail(NOT_ALLOWED);
    const acc = this.accounts.byId(id);
    if (!acc || acc.status === 'CLOSED') return fail('Account cannot be changed.');
    this.accounts.setStatus(id, status);
    this.audit.log(status === 'FROZEN' ? 'ACCOUNT_FROZEN' : 'ACCOUNT_UNFROZEN', acc.accountNo);
    return ok();
  }

  /** Closes an account; any balance is moved to another active account of the same member. */
  closeAccount(id: string, payoutAccountId?: string): Result {
    if (!this.auth.isSupervisor()) return fail(NOT_ALLOWED);
    const acc = this.accounts.byId(id);
    if (!acc || acc.status !== 'ACTIVE') return fail('Only an active account can be closed (unfreeze it first).');
    const linked = this.loans.items().some(
      (l) => l.accountId === id && ['PENDING', 'APPROVED', 'ACTIVE'].includes(l.status),
    );
    if (linked) return fail('This account is linked to an open loan.');
    const fd = this.fds.items().some((f) => f.accountId === id && f.status === 'ACTIVE');
    if (fd) return fail('This account is linked to an active fixed deposit.');

    if (acc.balance > 0) {
      const to = this.accounts.byId(payoutAccountId);
      if (!to || to.id === id || to.memberId !== acc.memberId || to.status !== 'ACTIVE') {
        return fail('Choose another active account of the same member to receive the balance.');
      }
      const date = nowIso();
      const out = this.ledger.post(id, 'DR', acc.balance, 'TRANSFER', `Closure - balance moved to ${to.accountNo}`, date);
      this.ledger.post(to.id, 'CR', out.amount, 'TRANSFER', `Closure balance from ${acc.accountNo}`, date, out.ref);
    }
    this.accounts.setStatus(id, 'CLOSED');
    this.audit.log('ACCOUNT_CLOSED', acc.accountNo);
    return ok();
  }

  // ---------- Counter ----------

  deposit(accountId: string, amount: number, narration: string): Result<Txn> {
    const r = this.ledger.deposit(accountId, amount, narration);
    if (r.ok) this.audit.log('DEPOSIT', `${r.data!.accountNo} ₹${r.data!.amount} (${r.data!.ref})`);
    return r;
  }

  withdraw(accountId: string, amount: number, narration: string): Result<Txn> {
    const limit = this.settings.settings().tellerWithdrawLimit;
    if (!this.auth.isSupervisor() && amount > limit) {
      return fail(`Withdrawals above ₹${limit} need a Branch Manager or Administrator.`);
    }
    const r = this.ledger.withdraw(accountId, amount, narration);
    if (r.ok) this.audit.log('WITHDRAWAL', `${r.data!.accountNo} ₹${r.data!.amount} (${r.data!.ref})`);
    return r;
  }

  transfer(fromId: string, toAccountNo: string, amount: number, narration: string): Result<Txn> {
    const limit = this.settings.settings().tellerWithdrawLimit;
    if (!this.auth.isSupervisor() && amount > limit) {
      return fail(`Transfers above ₹${limit} need a Branch Manager or Administrator.`);
    }
    const r = this.ledger.transfer(fromId, toAccountNo, amount, narration);
    if (r.ok) this.audit.log('TRANSFER', `${r.data!.accountNo} → ${toAccountNo} ₹${r.data!.amount} (${r.data!.ref})`);
    return r;
  }

  // ---------- Loans ----------

  applyLoan(input: LoanApplication): Result<Loan> {
    const m = this.members.byId(input.memberId);
    if (!m || m.status !== 'ACTIVE') return fail('Member is not active.');
    const acc = this.accounts.byId(input.accountId);
    if (!acc || acc.memberId !== input.memberId || acc.status !== 'ACTIVE') {
      return fail('Select an active account of this member.');
    }
    if (acc.type === 'RD') return fail('Choose a Savings or Current account for the loan.');
    if (!(input.principal >= 5000 && input.principal <= 5000000)) {
      return fail('Loan amount must be between ₹5,000 and ₹50,00,000.');
    }
    if (!Number.isInteger(input.tenureMonths) || input.tenureMonths < 6 || input.tenureMonths > 360) {
      return fail('Tenure must be between 6 and 360 months.');
    }
    const open = this.loans.byMember(input.memberId).filter((l) => ['PENDING', 'APPROVED', 'ACTIVE'].includes(l.status));
    if (open.length >= 3) return fail('This member already has 3 open loans.');

    const rate = this.settings.settings().loanRates[input.type];
    const loan = this.loans.create({
      memberId: input.memberId,
      accountId: input.accountId,
      type: input.type,
      purpose: input.purpose.trim(),
      principal: round2(input.principal),
      rate,
      tenureMonths: input.tenureMonths,
      emi: this.loans.calcEmi(input.principal, rate, input.tenureMonths),
    });
    this.audit.log('LOAN_APPLIED', `${loan.loanNo} ₹${loan.principal} for ${m.memberNo}`);
    return ok(loan);
  }

  decideLoan(id: string, approve: boolean, remarks: string): Result {
    if (!this.auth.isSupervisor()) return fail('Only a Branch Manager or Administrator can approve loans.');
    const loan = this.loans.byId(id);
    if (!loan || loan.status !== 'PENDING') return fail('Only pending applications can be decided.');
    this.loans.update(id, {
      status: approve ? 'APPROVED' : 'REJECTED',
      decidedBy: this.auth.currentStaff()?.name,
      decidedOn: nowIso(),
      remarks: remarks.trim(),
    });
    this.audit.log(approve ? 'LOAN_APPROVED' : 'LOAN_REJECTED', loan.loanNo);
    return ok();
  }

  disburseLoan(id: string): Result {
    if (!this.auth.isSupervisor()) return fail(NOT_ALLOWED);
    const loan = this.loans.byId(id);
    if (!loan || loan.status !== 'APPROVED') return fail('Only approved loans can be disbursed.');
    const acc = this.accounts.byId(loan.accountId);
    if (!acc || acc.status !== 'ACTIVE') return fail('The linked account is not active.');
    const start = nowIso();
    const r = this.ledger.credit(acc.id, loan.principal, 'LOAN_DISBURSAL', `Loan ${loan.loanNo} disbursed`, start);
    if (!r.ok) return fail(r.error!);
    this.loans.update(id, {
      status: 'ACTIVE',
      disbursedOn: start,
      schedule: this.loans.buildSchedule(loan.principal, loan.rate, loan.tenureMonths, start),
    });
    this.audit.log('LOAN_DISBURSED', `${loan.loanNo} ₹${loan.principal} to ${acc.accountNo}`);
    return ok();
  }

  /** Collects the next due EMI by debiting the loan's linked account. */
  collectEmi(id: string): Result<Txn> {
    const loan = this.loans.byId(id);
    if (!loan || loan.status !== 'ACTIVE') return fail('This loan is not active.');
    const next = this.loans.nextDue(loan);
    if (!next) return fail('All installments are already paid.');
    const r = this.ledger.debit(loan.accountId, next.emi, 'EMI', `EMI ${next.no}/${loan.tenureMonths} for ${loan.loanNo}`);
    if (!r.ok) return r;
    const schedule = loan.schedule.map((i) => (i.no === next.no ? { ...i, paid: true, paidOn: nowIso() } : i));
    const closed = schedule.every((i) => i.paid);
    this.loans.update(id, { schedule, status: closed ? 'CLOSED' : 'ACTIVE' });
    this.audit.log('EMI_COLLECTED', `${loan.loanNo} installment ${next.no} ₹${next.emi}`);
    return r;
  }

  // ---------- Fixed deposits ----------

  openFd(input: FdApplication): Result<FixedDeposit> {
    const m = this.members.byId(input.memberId);
    if (!m || m.status !== 'ACTIVE') return fail('Member is not active.');
    const acc = this.accounts.byId(input.accountId);
    if (!acc || acc.memberId !== input.memberId || acc.status !== 'ACTIVE' || acc.type === 'RD') {
      return fail('Select an active Savings or Current account of this member.');
    }
    if (!(input.principal >= 5000)) return fail('Minimum fixed deposit amount is ₹5,000.');
    if (!Number.isInteger(input.tenureMonths) || input.tenureMonths < 6 || input.tenureMonths > 120) {
      return fail('Tenure must be between 6 and 120 months.');
    }
    const start = nowIso();
    const debit = this.ledger.debit(acc.id, input.principal, 'FD_OPEN', 'Fixed deposit opened');
    if (!debit.ok) return fail(debit.error!);
    const rate = this.settings.fdRateFor(input.tenureMonths);
    const fd = this.fds.create({
      memberId: input.memberId,
      accountId: acc.id,
      principal: round2(input.principal),
      rate,
      tenureMonths: input.tenureMonths,
      startDate: start,
      maturityDate: addMonths(start, input.tenureMonths),
      maturityAmount: this.fds.maturityAmount(input.principal, rate, input.tenureMonths),
    });
    this.audit.log('FD_OPENED', `${fd.fdNo} ₹${fd.principal} for ${m.memberNo}`);
    return ok(fd);
  }

  closeFd(id: string): Result<number> {
    const fd = this.fds.byId(id);
    if (!fd || fd.status !== 'ACTIVE') return fail('This deposit is already closed.');
    const matured = this.fds.isMatured(fd);
    if (!matured && !this.auth.isSupervisor()) return fail('Premature closure needs a Branch Manager or Administrator.');
    const acc = this.accounts.byId(fd.accountId);
    if (!acc || acc.status === 'CLOSED') return fail('The linked account is closed. Reopen or link another account first.');
    const payout = this.fds.payoutNow(fd);
    const r = this.ledger.credit(acc.id, payout, 'FD_CLOSE', `${fd.fdNo} ${matured ? 'matured' : 'closed prematurely'}`);
    if (!r.ok) return fail(r.error!);
    this.fds.update(id, { status: matured ? 'CLOSED' : 'PREMATURE', closedOn: nowIso(), payout });
    this.audit.log(matured ? 'FD_MATURED' : 'FD_PREMATURE_CLOSE', `${fd.fdNo} payout ₹${payout}`);
    return ok(payout);
  }

  // ---------- Month end ----------

  postMonthlyInterest(): Result<{ count: number; total: number }> {
    if (!this.auth.hasRole('ADMIN')) return fail('Only an Administrator can post interest.');
    const rate = this.settings.settings().savingsRate;
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${now.getMonth()}`;
    const label = now.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    let count = 0;
    let total = 0;
    for (const a of this.accounts.items()) {
      if (a.type !== 'SAVINGS' || a.status !== 'ACTIVE' || a.balance <= 0) continue;
      const done = this.ledger.forAccount(a.id).some((t) => {
        const d = new Date(t.date);
        return t.type === 'INTEREST' && `${d.getFullYear()}-${d.getMonth()}` === monthKey;
      });
      if (done) continue;
      const interest = round2((a.balance * rate) / 1200);
      if (interest <= 0) continue;
      this.ledger.post(a.id, 'CR', interest, 'INTEREST', `Savings interest for ${label}`);
      count++;
      total = round2(total + interest);
    }
    this.audit.log('INTEREST_POSTED', `${count} accounts, ₹${total} for ${label}`);
    return ok({ count, total });
  }
}

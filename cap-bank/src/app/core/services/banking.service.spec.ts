import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AccountService } from './account.service';
import { AuthService } from './auth.service';
import { BankingService } from './banking.service';
import { LoanService } from './loan.service';
import { MemberService } from './member.service';

describe('BankingService', () => {
  let bank: BankingService;
  let auth: AuthService;
  let accounts: AccountService;
  let loans: LoanService;
  let memberId: string;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'login', children: [] }])] });
    auth = TestBed.inject(AuthService);
    bank = TestBed.inject(BankingService);
    accounts = TestBed.inject(AccountService);
    loans = TestBed.inject(LoanService);
    memberId = TestBed.inject(MemberService).create({
      name: 'Test Member', dob: '1985-01-01', gender: 'Male', phone: '9876543210', email: '',
      address: 'Pune', idType: 'Aadhaar', idNumber: '111122223333', nomineeName: 'N', nomineeRelation: 'Spouse', shareCapital: 1000,
    }).data!.id;
  });

  it('enforces the minimum opening deposit and minimum balance', () => {
    auth.login('teller', 'teller123');
    expect(bank.openAccount(memberId, 'SAVINGS', 100).ok).toBe(false);
    const acc = bank.openAccount(memberId, 'SAVINGS', 1000).data!;
    expect(bank.withdraw(acc.id, 600, '').ok).toBe(false); // would leave < ₹500
    expect(bank.withdraw(acc.id, 500, '').ok).toBe(true);
    expect(accounts.byId(acc.id)!.balance).toBe(500);
  });

  it('limits tellers on large withdrawals but not managers', () => {
    auth.login('teller', 'teller123');
    const acc = bank.openAccount(memberId, 'SAVINGS', 200000).data!;
    expect(bank.withdraw(acc.id, 60000, '').ok).toBe(false);
    auth.logout();
    auth.login('manager', 'manager123');
    expect(bank.withdraw(acc.id, 60000, '').ok).toBe(true);
  });

  it('runs a loan through apply, approve, disburse and EMI collection', () => {
    auth.login('teller', 'teller123');
    const acc = bank.openAccount(memberId, 'SAVINGS', 50000).data!;
    const loan = bank.applyLoan({ memberId, accountId: acc.id, type: 'PERSONAL', purpose: 'Test', principal: 100000, tenureMonths: 12 }).data!;
    expect(bank.decideLoan(loan.id, true, '').ok).toBe(false); // teller cannot approve

    auth.logout();
    auth.login('manager', 'manager123');
    expect(bank.disburseLoan(loan.id).ok).toBe(false); // not approved yet
    expect(bank.decideLoan(loan.id, true, 'ok').ok).toBe(true);
    expect(bank.disburseLoan(loan.id).ok).toBe(true);
    expect(accounts.byId(acc.id)!.balance).toBe(150000);

    const active = loans.byId(loan.id)!;
    expect(active.schedule.length).toBe(12);
    expect(active.schedule.at(-1)!.balance).toBe(0);
    expect(bank.collectEmi(loan.id).ok).toBe(true);
    expect(loans.byId(loan.id)!.schedule[0].paid).toBe(true);
    expect(accounts.byId(acc.id)!.balance).toBeCloseTo(150000 - active.emi, 2);
  });

  it('closes a fixed deposit and credits the maturity or premature payout', () => {
    auth.login('manager', 'manager123');
    const acc = bank.openAccount(memberId, 'SAVINGS', 100000).data!;
    const fd = bank.openFd({ memberId, accountId: acc.id, principal: 50000, tenureMonths: 12 }).data!;
    expect(accounts.byId(acc.id)!.balance).toBe(50000);
    const r = bank.closeFd(fd.id);
    expect(r.ok).toBe(true);
    expect(accounts.byId(acc.id)!.balance).toBeGreaterThanOrEqual(100000 - 1);
  });
});

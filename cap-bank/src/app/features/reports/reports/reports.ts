import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ACCOUNT_TYPE_LABEL, AccountType, LOAN_TYPE_LABEL, LoanStatus, LoanType } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { DepositService } from '../../../core/services/deposit.service';
import { LoanService } from '../../../core/services/loan.service';
import { MemberService } from '../../../core/services/member.service';
import { round2 } from '../../../core/utils';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { PageHeader } from '../../../shared/components/page-header/page-header';

type Tab = 'summary' | 'holdings' | 'loans';

@Component({
  selector: 'app-reports',
  imports: [CurrencyPipe, PageHeader, DataTable],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class Reports {
  private accounts = inject(AccountService);
  private members = inject(MemberService);
  private loans = inject(LoanService);
  private fds = inject(DepositService);

  tab = signal<Tab>('summary');
  tabs: { key: Tab; label: string }[] = [
    { key: 'summary', label: 'Branch summary' },
    { key: 'holdings', label: 'Member holdings' },
    { key: 'loans', label: 'Loan book' },
  ];

  byAccountType = computed(() =>
    (Object.keys(ACCOUNT_TYPE_LABEL) as AccountType[]).map((t) => {
      const list = this.accounts.items().filter((a) => a.type === t && a.status !== 'CLOSED');
      return { label: ACCOUNT_TYPE_LABEL[t], count: list.length, balance: round2(list.reduce((s, a) => s + a.balance, 0)) };
    }),
  );

  fdSummary = computed(() => {
    const list = this.fds.items().filter((f) => f.status === 'ACTIVE');
    return {
      count: list.length,
      principal: round2(list.reduce((s, f) => s + f.principal, 0)),
      maturity: round2(list.reduce((s, f) => s + f.maturityAmount, 0)),
    };
  });

  byLoanStatus = computed(() =>
    (['PENDING', 'APPROVED', 'ACTIVE', 'CLOSED', 'REJECTED'] as LoanStatus[]).map((s) => {
      const list = this.loans.items().filter((l) => l.status === s);
      return { label: s, count: list.length, amount: round2(list.reduce((t, l) => t + l.principal, 0)) };
    }),
  );

  holdings = computed(() =>
    this.members.items().map((m) => {
      const deposits = this.accounts.items().filter((a) => a.memberId === m.id && a.status !== 'CLOSED').reduce((s, a) => s + a.balance, 0);
      const fd = this.fds.items().filter((f) => f.memberId === m.id && f.status === 'ACTIVE').reduce((s, f) => s + f.principal, 0);
      const loan = this.loans.items().filter((l) => l.memberId === m.id).reduce((s, l) => s + this.loans.outstanding(l), 0);
      return { memberNo: m.memberNo, name: m.name, deposits: round2(deposits), fd: round2(fd), loan: round2(loan), net: round2(deposits + fd - loan) };
    }),
  );
  holdingCols: Column[] = [
    { key: 'memberNo', label: 'Member no.' },
    { key: 'name', label: 'Name' },
    { key: 'deposits', label: 'Deposits', type: 'money' },
    { key: 'fd', label: 'Fixed deposits', type: 'money' },
    { key: 'loan', label: 'Loan outstanding', type: 'money' },
    { key: 'net', label: 'Net position', type: 'money' },
  ];

  loanBook = computed(() =>
    this.loans.items().filter((l) => l.status === 'ACTIVE').map((l) => ({
      loanNo: l.loanNo,
      member: this.members.nameOf(l.memberId),
      type: LOAN_TYPE_LABEL[l.type as LoanType],
      principal: l.principal,
      outstanding: this.loans.outstanding(l),
      overdue: this.loans.overdue(l).length,
      overdueAmount: round2(this.loans.overdue(l).reduce((s, i) => s + i.emi, 0)),
    })),
  );
  loanCols: Column[] = [
    { key: 'loanNo', label: 'Loan no.' },
    { key: 'member', label: 'Member' },
    { key: 'type', label: 'Type' },
    { key: 'principal', label: 'Sanctioned', type: 'money' },
    { key: 'outstanding', label: 'Outstanding', type: 'money' },
    { key: 'overdue', label: 'Overdue EMIs', type: 'number' },
    { key: 'overdueAmount', label: 'Overdue amount', type: 'money' },
  ];
}

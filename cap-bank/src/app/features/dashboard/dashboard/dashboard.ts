import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LOAN_TYPE_LABEL, LoanType } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { AuthService } from '../../../core/services/auth.service';
import { DepositService } from '../../../core/services/deposit.service';
import { LedgerService } from '../../../core/services/ledger.service';
import { LoanService } from '../../../core/services/loan.service';
import { MemberService } from '../../../core/services/member.service';
import { SettingsService } from '../../../core/services/settings.service';
import { isToday, round2 } from '../../../core/utils';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { MiniChart } from '../../../shared/components/mini-chart/mini-chart';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatCard } from '../../../shared/components/stat-card/stat-card';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, RouterLink, PageHeader, StatCard, MiniChart, DataTable],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private members = inject(MemberService);
  private accounts = inject(AccountService);
  private ledger = inject(LedgerService);
  private loans = inject(LoanService);
  private fds = inject(DepositService);
  private router = inject(Router);
  protected auth = inject(AuthService);
  protected settings = inject(SettingsService).settings;
  protected typeLabel = LOAN_TYPE_LABEL;

  activeMembers = computed(() => this.members.active().length);
  activeAccounts = computed(() => this.accounts.items().filter((a) => a.status === 'ACTIVE').length);

  totalDeposits = computed(() => {
    const acc = this.accounts.items().filter((a) => a.status !== 'CLOSED').reduce((s, a) => s + a.balance, 0);
    const fd = this.fds.items().filter((f) => f.status === 'ACTIVE').reduce((s, f) => s + f.principal, 0);
    return round2(acc + fd);
  });

  loanOutstanding = computed(() => round2(this.loans.items().reduce((s, l) => s + this.loans.outstanding(l), 0)));
  pending = computed(() => this.loans.items().filter((l) => l.status === 'PENDING'));
  overdueCount = computed(() => this.loans.items().reduce((s, l) => s + this.loans.overdue(l).length, 0));
  todayTxns = computed(() => this.ledger.txns().filter((t) => isToday(t.date)));

  chart = computed(() => {
    const days: Date[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push(d);
    }
    const sum = (dir: 'CR' | 'DR', day: Date) =>
      this.ledger
        .txns()
        .filter((t) => t.direction === dir && ['DEPOSIT', 'OPENING', 'WITHDRAWAL'].includes(t.type) && new Date(t.date).toDateString() === day.toDateString())
        .reduce((s, t) => s + t.amount, 0);
    return {
      labels: days.map((d) => d.toLocaleDateString('en-IN', { weekday: 'short' })),
      series: [
        { name: 'Deposits', color: '#0f7a62', values: days.map((d) => sum('CR', d)) },
        { name: 'Withdrawals', color: '#e0a526', values: days.map((d) => sum('DR', d)) },
      ],
    };
  });

  portfolio = computed(() =>
    (Object.keys(LOAN_TYPE_LABEL) as LoanType[]).map((type) => {
      const list = this.loans.items().filter((l) => l.type === type && l.status === 'ACTIVE');
      return { type, count: list.length, outstanding: round2(list.reduce((s, l) => s + this.loans.outstanding(l), 0)) };
    }),
  );

  recent = computed(() => this.ledger.txns().slice(0, 8));
  columns: Column[] = [
    { key: 'date', label: 'Time', type: 'datetime' },
    { key: 'accountNo', label: 'Account' },
    { key: 'narration', label: 'Narration' },
    { key: 'direction', label: 'Dr/Cr', type: 'badge' },
    { key: 'amount', label: 'Amount', type: 'money' },
  ];

  memberName(id: string): string {
    return this.members.nameOf(id);
  }

  open(loanId: string): void {
    this.router.navigate(['/loans', loanId]);
  }
}

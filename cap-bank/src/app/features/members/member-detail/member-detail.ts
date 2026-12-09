import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ACCOUNT_TYPE_LABEL, LOAN_TYPE_LABEL } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { AuthService } from '../../../core/services/auth.service';
import { BankingService } from '../../../core/services/banking.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DepositService } from '../../../core/services/deposit.service';
import { LoanService } from '../../../core/services/loan.service';
import { MemberService } from '../../../core/services/member.service';
import { ToastService } from '../../../core/services/toast.service';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-member-detail',
  imports: [CurrencyPipe, DatePipe, RouterLink, PageHeader, DataTable, StatusBadge, EmptyState],
  templateUrl: './member-detail.html',
  styleUrl: './member-detail.css',
})
export class MemberDetail {
  private members = inject(MemberService);
  private accountsSvc = inject(AccountService);
  private loansSvc = inject(LoanService);
  private fdsSvc = inject(DepositService);
  private banking = inject(BankingService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private router = inject(Router);
  protected auth = inject(AuthService);

  id = input.required<string>();
  member = computed(() => this.members.byId(this.id()));
  accounts = computed(() => this.accountsSvc.items().filter((a) => a.memberId === this.id()));
  loans = computed(() => this.loansSvc.items().filter((l) => l.memberId === this.id()));
  fds = computed(() => this.fdsSvc.items().filter((f) => f.memberId === this.id()));
  totalBalance = computed(() => this.accounts().filter((a) => a.status !== 'CLOSED').reduce((s, a) => s + a.balance, 0));

  accountCols: Column[] = [
    { key: 'accountNo', label: 'Account no.' },
    { key: 'type', label: 'Type', value: (a) => ACCOUNT_TYPE_LABEL[a.type as keyof typeof ACCOUNT_TYPE_LABEL] },
    { key: 'balance', label: 'Balance', type: 'money' },
    { key: 'status', label: 'Status', type: 'badge' },
  ];
  loanCols: Column[] = [
    { key: 'loanNo', label: 'Loan no.' },
    { key: 'type', label: 'Type', value: (l) => LOAN_TYPE_LABEL[l.type as keyof typeof LOAN_TYPE_LABEL] },
    { key: 'principal', label: 'Amount', type: 'money' },
    { key: 'emi', label: 'EMI', type: 'money' },
    { key: 'status', label: 'Status', type: 'badge' },
  ];
  fdCols: Column[] = [
    { key: 'fdNo', label: 'FD no.' },
    { key: 'principal', label: 'Principal', type: 'money' },
    { key: 'rate', label: 'Rate %', type: 'number' },
    { key: 'maturityDate', label: 'Maturity', type: 'date' },
    { key: 'status', label: 'Status', type: 'badge' },
  ];

  openAccount(a: { id: string }): void {
    this.router.navigate(['/accounts', a.id]);
  }
  openLoan(l: { id: string }): void {
    this.router.navigate(['/loans', l.id]);
  }

  async toggleStatus(): Promise<void> {
    const m = this.member();
    if (!m) return;
    const next = m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const yes = await this.confirm.ask({
      title: next === 'INACTIVE' ? 'Deactivate member?' : 'Activate member?',
      message: `${m.name} (${m.memberNo}) will be marked ${next.toLowerCase()}.`,
      confirmText: next === 'INACTIVE' ? 'Deactivate' : 'Activate',
      danger: next === 'INACTIVE',
    });
    if (!yes) return;
    const r = this.banking.setMemberStatus(m.id, next);
    if (r.ok) this.toast.success(`Member ${next.toLowerCase()}.`);
    else this.toast.error(r.error ?? 'Not allowed.');
  }
}

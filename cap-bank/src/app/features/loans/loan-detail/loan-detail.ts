import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LOAN_TYPE_LABEL } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { AuthService } from '../../../core/services/auth.service';
import { BankingService } from '../../../core/services/banking.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { LoanService } from '../../../core/services/loan.service';
import { MemberService } from '../../../core/services/member.service';
import { ToastService } from '../../../core/services/toast.service';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Modal } from '../../../shared/components/modal/modal';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-loan-detail',
  imports: [CurrencyPipe, DatePipe, RouterLink, PageHeader, DataTable, StatusBadge, StatCard, EmptyState, Modal],
  templateUrl: './loan-detail.html',
  styleUrl: './loan-detail.css',
})
export class LoanDetail {
  private loans = inject(LoanService);
  private members = inject(MemberService);
  private accounts = inject(AccountService);
  private banking = inject(BankingService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  protected auth = inject(AuthService);
  protected typeLabel = LOAN_TYPE_LABEL;

  id = input.required<string>();
  loan = computed(() => this.loans.byId(this.id()));
  member = computed(() => this.members.byId(this.loan()?.memberId));
  account = computed(() => this.accounts.byId(this.loan()?.accountId));
  outstanding = computed(() => (this.loan() ? this.loans.outstanding(this.loan()!) : 0));
  next = computed(() => (this.loan() ? this.loans.nextDue(this.loan()!) : undefined));
  overdueCount = computed(() => (this.loan() ? this.loans.overdue(this.loan()!).length : 0));
  paidCount = computed(() => this.loan()?.schedule.filter((i) => i.paid).length ?? 0);

  decision = signal<'approve' | 'reject' | null>(null);
  remarks = signal('');
  decisionError = signal('');

  columns: Column[] = [
    { key: 'no', label: '#', type: 'number' },
    { key: 'dueDate', label: 'Due date', type: 'date' },
    { key: 'emi', label: 'EMI', type: 'money' },
    { key: 'principal', label: 'Principal', type: 'money' },
    { key: 'interest', label: 'Interest', type: 'money' },
    { key: 'balance', label: 'Balance', type: 'money' },
    {
      key: 'state', label: 'Status', type: 'badge',
      value: (i) => (i.paid ? 'PAID' : new Date(i.dueDate).getTime() < Date.now() ? 'OVERDUE' : 'DUE'),
    },
    { key: 'paidOn', label: 'Paid on', type: 'date' },
  ];

  startDecision(kind: 'approve' | 'reject'): void {
    this.remarks.set('');
    this.decisionError.set('');
    this.decision.set(kind);
  }

  confirmDecision(): void {
    const kind = this.decision();
    if (!kind) return;
    if (kind === 'reject' && !this.remarks().trim()) return this.decisionError.set('Please enter a reason for rejection.');
    const r = this.banking.decideLoan(this.id(), kind === 'approve', this.remarks());
    if (!r.ok) return this.decisionError.set(r.error ?? 'Not allowed.');
    this.decision.set(null);
    this.toast.success(kind === 'approve' ? 'Loan approved.' : 'Loan rejected.');
  }

  async disburse(): Promise<void> {
    const l = this.loan();
    if (!l) return;
    const yes = await this.confirm.ask({
      title: 'Disburse loan?',
      message: `₹${l.principal} will be credited to account ${this.account()?.accountNo} and the EMI schedule will start today.`,
      confirmText: 'Disburse',
    });
    if (!yes) return;
    const r = this.banking.disburseLoan(l.id);
    if (r.ok) this.toast.success('Loan disbursed.');
    else this.toast.error(r.error ?? 'Could not disburse.');
  }

  async collect(): Promise<void> {
    const n = this.next();
    if (!n) return;
    const yes = await this.confirm.ask({
      title: `Collect EMI ${n.no}?`,
      message: `₹${n.emi} will be debited from account ${this.account()?.accountNo}.`,
      confirmText: 'Collect EMI',
    });
    if (!yes) return;
    const r = this.banking.collectEmi(this.id());
    if (r.ok) this.toast.success('EMI collected.');
    else this.toast.error(r.error ?? 'Could not collect EMI.');
  }
}

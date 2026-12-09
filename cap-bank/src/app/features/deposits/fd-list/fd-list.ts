import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BankingService } from '../../../core/services/banking.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DepositService } from '../../../core/services/deposit.service';
import { MemberService } from '../../../core/services/member.service';
import { ToastService } from '../../../core/services/toast.service';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { Modal } from '../../../shared/components/modal/modal';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-fd-list',
  imports: [CurrencyPipe, DatePipe, RouterLink, PageHeader, DataTable, Modal, StatusBadge],
  templateUrl: './fd-list.html',
  styleUrl: './fd-list.css',
})
export class FdList {
  private fds = inject(DepositService);
  private members = inject(MemberService);
  private banking = inject(BankingService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  selectedId = signal<string | null>(null);
  selected = computed(() => this.fds.byId(this.selectedId()));
  matured = computed(() => (this.selected() ? this.fds.isMatured(this.selected()!) : false));
  payout = computed(() => (this.selected() ? this.fds.payoutNow(this.selected()!) : 0));
  memberName = computed(() => this.members.nameOf(this.selected()?.memberId ?? ''));

  rows = this.fds.items;
  columns: Column[] = [
    { key: 'fdNo', label: 'FD no.' },
    { key: 'member', label: 'Member', value: (f) => this.members.nameOf(f.memberId) },
    { key: 'principal', label: 'Principal', type: 'money' },
    { key: 'rate', label: 'Rate %', type: 'number' },
    { key: 'tenureMonths', label: 'Months', type: 'number' },
    { key: 'maturityDate', label: 'Maturity date', type: 'date' },
    { key: 'maturityAmount', label: 'Maturity value', type: 'money' },
    { key: 'state', label: 'Status', type: 'badge', value: (f) => (f.status === 'ACTIVE' && this.fds.isMatured(f) ? 'MATURED' : f.status) },
  ];

  async close(): Promise<void> {
    const fd = this.selected();
    if (!fd) return;
    const yes = await this.confirm.ask({
      title: this.matured() ? 'Close matured deposit?' : 'Close prematurely?',
      message: `₹${this.payout()} will be credited to the linked account.`,
      confirmText: 'Close deposit',
      danger: !this.matured(),
    });
    if (!yes) return;
    const r = this.banking.closeFd(fd.id);
    if (r.ok) {
      this.toast.success(`Deposit closed. ₹${r.data} credited.`);
      this.selectedId.set(null);
    } else this.toast.error(r.error ?? 'Could not close.');
  }
}

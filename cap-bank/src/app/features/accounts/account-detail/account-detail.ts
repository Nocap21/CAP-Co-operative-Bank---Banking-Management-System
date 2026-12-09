import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ACCOUNT_TYPE_LABEL } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { AuthService } from '../../../core/services/auth.service';
import { BankingService } from '../../../core/services/banking.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { LedgerService } from '../../../core/services/ledger.service';
import { MemberService } from '../../../core/services/member.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Modal } from '../../../shared/components/modal/modal';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-account-detail',
  imports: [CurrencyPipe, DatePipe, RouterLink, PageHeader, DataTable, StatusBadge, EmptyState, Modal],
  templateUrl: './account-detail.html',
  styleUrl: './account-detail.css',
})
export class AccountDetail {
  private accounts = inject(AccountService);
  private members = inject(MemberService);
  private ledger = inject(LedgerService);
  private banking = inject(BankingService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private router = inject(Router);
  protected auth = inject(AuthService);
  protected settings = inject(SettingsService).settings;
  protected typeLabel = ACCOUNT_TYPE_LABEL;

  id = input.required<string>();
  account = computed(() => this.accounts.byId(this.id()));
  member = computed(() => this.members.byId(this.account()?.memberId));
  txns = computed(() => this.ledger.txns().filter((t) => t.accountId === this.id()));
  payoutOptions = computed(() => {
    const a = this.account();
    return a ? this.accounts.items().filter((x) => x.memberId === a.memberId && x.id !== a.id && x.status === 'ACTIVE') : [];
  });

  closeOpen = signal(false);
  payoutId = signal('');
  closeError = signal('');

  columns: Column[] = [
    { key: 'date', label: 'Date', type: 'datetime' },
    { key: 'narration', label: 'Narration' },
    { key: 'ref', label: 'Ref' },
    { key: 'debit', label: 'Debit', type: 'money', value: (t) => (t.direction === 'DR' ? t.amount : null) },
    { key: 'credit', label: 'Credit', type: 'money', value: (t) => (t.direction === 'CR' ? t.amount : null) },
    { key: 'balanceAfter', label: 'Balance', type: 'money' },
  ];

  async toggleFreeze(): Promise<void> {
    const a = this.account();
    if (!a) return;
    const freeze = a.status === 'ACTIVE';
    const yes = await this.confirm.ask({
      title: freeze ? 'Freeze account?' : 'Unfreeze account?',
      message: freeze ? 'Debits will be blocked until it is unfrozen.' : 'The account will accept debits again.',
      confirmText: freeze ? 'Freeze' : 'Unfreeze',
      danger: freeze,
    });
    if (!yes) return;
    const r = this.banking.setAccountStatus(a.id, freeze ? 'FROZEN' : 'ACTIVE');
    if (r.ok) this.toast.success(freeze ? 'Account frozen.' : 'Account unfrozen.');
    else this.toast.error(r.error ?? 'Not allowed.');
  }

  startClose(): void {
    this.closeError.set('');
    this.payoutId.set(this.payoutOptions()[0]?.id ?? '');
    this.closeOpen.set(true);
  }

  doClose(): void {
    const a = this.account();
    if (!a) return;
    const r = this.banking.closeAccount(a.id, this.payoutId() || undefined);
    if (!r.ok) return this.closeError.set(r.error ?? 'Could not close.');
    this.closeOpen.set(false);
    this.toast.success('Account closed.');
  }

  goCounter(mode: 'deposit' | 'withdraw'): void {
    this.router.navigate(['/counter'], { queryParams: { accountId: this.id(), mode } });
  }

  print(): void {
    window.print();
  }
}

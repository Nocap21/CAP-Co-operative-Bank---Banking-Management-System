import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Txn } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { AuthService } from '../../../core/services/auth.service';
import { BankingService } from '../../../core/services/banking.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { AccountLookup } from '../../../shared/components/account-lookup/account-lookup';
import { FormField } from '../../../shared/components/form-field/form-field';
import { Modal } from '../../../shared/components/modal/modal';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { TxnReceipt } from '../../../shared/components/txn-receipt/txn-receipt';

type Mode = 'deposit' | 'withdraw' | 'transfer';

@Component({
  selector: 'app-counter',
  imports: [PageHeader, FormField, AccountLookup, Modal, TxnReceipt],
  templateUrl: './counter.html',
  styleUrl: './counter.css',
})
export class Counter implements OnInit {
  private accounts = inject(AccountService);
  private banking = inject(BankingService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  protected settings = inject(SettingsService).settings;

  /** From ?accountId= and ?mode= */
  accountId = input<string>();
  mode = input<Mode>();

  tab = signal<Mode>('deposit');
  tabs: { key: Mode; label: string }[] = [
    { key: 'deposit', label: 'Deposit' },
    { key: 'withdraw', label: 'Withdraw' },
    { key: 'transfer', label: 'Transfer' },
  ];

  fromId = signal<string | null>(null);
  toId = signal<string | null>(null);
  amount = signal('');
  narration = signal('');
  error = signal('');
  receipt = signal<Txn | null>(null);

  from = computed(() => this.accounts.byId(this.fromId()));
  to = computed(() => this.accounts.byId(this.toId()));
  limitNote = computed(() =>
    this.auth.isSupervisor() ? '' : `Teller limit: ₹${this.settings().tellerWithdrawLimit} per withdrawal/transfer`,
  );

  ngOnInit(): void {
    const id = this.accountId();
    if (id && this.accounts.byId(id)) this.fromId.set(id);
    const m = this.mode();
    if (m === 'deposit' || m === 'withdraw' || m === 'transfer') this.tab.set(m);
  }

  setTab(t: Mode): void {
    this.tab.set(t);
    this.error.set('');
  }

  submit(): void {
    this.error.set('');
    const from = this.from();
    const amount = Number(this.amount());
    if (!from) return this.error.set('Select an account.');
    if (!(amount > 0)) return this.error.set('Enter an amount greater than zero.');

    let r;
    switch (this.tab()) {
      case 'deposit':
        r = this.banking.deposit(from.id, amount, this.narration());
        break;
      case 'withdraw':
        r = this.banking.withdraw(from.id, amount, this.narration());
        break;
      default: {
        const to = this.to();
        if (!to) return this.error.set('Select the destination account.');
        r = this.banking.transfer(from.id, to.accountNo, amount, this.narration());
      }
    }
    if (!r.ok) return this.error.set(r.error ?? 'Transaction failed.');
    this.toast.success('Transaction successful.');
    this.receipt.set(r.data!);
    this.amount.set('');
    this.narration.set('');
  }
}

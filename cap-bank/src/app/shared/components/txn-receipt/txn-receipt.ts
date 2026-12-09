import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { Txn } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { MemberService } from '../../../core/services/member.service';
import { SettingsService } from '../../../core/services/settings.service';

@Component({
  selector: 'app-txn-receipt',
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './txn-receipt.html',
  styleUrl: './txn-receipt.css',
})
export class TxnReceipt {
  private accounts = inject(AccountService);
  private members = inject(MemberService);
  protected settings = inject(SettingsService).settings;

  txn = input.required<Txn>();
  holder = computed(() => {
    const a = this.accounts.byId(this.txn().accountId);
    return a ? this.members.nameOf(a.memberId) : '';
  });

  print(): void {
    window.print();
  }
}

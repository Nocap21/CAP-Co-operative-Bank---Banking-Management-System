import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input, model, signal } from '@angular/core';
import { ACCOUNT_TYPE_LABEL, Account } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { MemberService } from '../../../core/services/member.service';
import { StatusBadge } from '../status-badge/status-badge';

/** Search an account by number, member name or member number. Two-way binds the account id. */
@Component({
  selector: 'app-account-lookup',
  imports: [CurrencyPipe, StatusBadge],
  templateUrl: './account-lookup.html',
  styleUrl: './account-lookup.css',
})
export class AccountLookup {
  private accounts = inject(AccountService);
  private members = inject(MemberService);

  label = input('Account');
  excludeId = input<string | null>(null);
  value = model<string | null>(null);

  protected typeLabel = ACCOUNT_TYPE_LABEL;
  query = signal('');

  selected = computed(() => this.accounts.byId(this.value()));
  holder = computed(() => {
    const a = this.selected();
    return a ? this.members.nameOf(a.memberId) : '';
  });

  matches = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (q.length < 2) return [];
    const ex = this.excludeId();
    return this.accounts
      .items()
      .filter((a) => {
        if (a.status === 'CLOSED' || a.id === ex) return false;
        const m = this.members.byId(a.memberId);
        return (
          a.accountNo.includes(q) ||
          (m?.name.toLowerCase().includes(q) ?? false) ||
          (m?.memberNo.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 6);
  });

  holderOf(a: Account): string {
    return this.members.nameOf(a.memberId);
  }

  onInput(v: string): void {
    this.query.set(v);
    const exact = this.accounts.byNo(v);
    if (exact && exact.status !== 'CLOSED' && exact.id !== this.excludeId()) this.pick(exact);
  }

  pick(a: Account): void {
    this.value.set(a.id);
    this.query.set('');
  }

  clear(): void {
    this.value.set(null);
    this.query.set('');
  }
}

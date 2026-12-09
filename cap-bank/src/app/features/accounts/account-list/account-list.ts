import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ACCOUNT_TYPE_LABEL, AccountType } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { MemberService } from '../../../core/services/member.service';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-account-list',
  imports: [RouterLink, PageHeader, DataTable],
  templateUrl: './account-list.html',
  styleUrl: './account-list.css',
})
export class AccountList {
  private accounts = inject(AccountService);
  private members = inject(MemberService);
  private router = inject(Router);

  type = signal<'ALL' | AccountType>('ALL');
  types = ['ALL', 'SAVINGS', 'CURRENT', 'RD'] as const;
  status = signal<'ALL' | 'ACTIVE' | 'FROZEN' | 'CLOSED'>('ALL');
  statuses = ['ALL', 'ACTIVE', 'FROZEN', 'CLOSED'] as const;

  rows = computed(() =>
    this.accounts.items().filter(
      (a) => (this.type() === 'ALL' || a.type === this.type()) && (this.status() === 'ALL' || a.status === this.status()),
    ),
  );

  columns: Column[] = [
    { key: 'accountNo', label: 'Account no.' },
    { key: 'holder', label: 'Holder', value: (a) => this.members.nameOf(a.memberId) },
    { key: 'type', label: 'Type', value: (a) => ACCOUNT_TYPE_LABEL[a.type as AccountType] },
    { key: 'balance', label: 'Balance', type: 'money' },
    { key: 'openedOn', label: 'Opened', type: 'date' },
    { key: 'status', label: 'Status', type: 'badge' },
  ];

  open(a: { id: string }): void {
    this.router.navigate(['/accounts', a.id]);
  }
}

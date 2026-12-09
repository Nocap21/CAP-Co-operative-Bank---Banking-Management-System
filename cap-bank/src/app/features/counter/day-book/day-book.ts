import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { TxnType } from '../../../core/models';
import { LedgerService } from '../../../core/services/ledger.service';
import { dateInputValue, round2 } from '../../../core/utils';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatCard } from '../../../shared/components/stat-card/stat-card';

@Component({
  selector: 'app-day-book',
  imports: [CurrencyPipe, PageHeader, DataTable, StatCard],
  templateUrl: './day-book.html',
  styleUrl: './day-book.css',
})
export class DayBook {
  private ledger = inject(LedgerService);

  from = signal(dateInputValue(new Date(Date.now() - 6 * 86400000)));
  to = signal(dateInputValue());
  type = signal<'ALL' | TxnType>('ALL');
  types: ('ALL' | TxnType)[] = ['ALL', 'DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'OPENING', 'LOAN_DISBURSAL', 'EMI', 'FD_OPEN', 'FD_CLOSE', 'INTEREST'];

  rows = computed(() => {
    const from = this.from() ? new Date(this.from() + 'T00:00:00').getTime() : -Infinity;
    const to = this.to() ? new Date(this.to() + 'T23:59:59').getTime() : Infinity;
    return this.ledger.txns().filter((t) => {
      const time = new Date(t.date).getTime();
      return time >= from && time <= to && (this.type() === 'ALL' || t.type === this.type());
    });
  });

  credits = computed(() => round2(this.rows().filter((t) => t.direction === 'CR').reduce((s, t) => s + t.amount, 0)));
  debits = computed(() => round2(this.rows().filter((t) => t.direction === 'DR').reduce((s, t) => s + t.amount, 0)));

  columns: Column[] = [
    { key: 'date', label: 'Date & time', type: 'datetime' },
    { key: 'ref', label: 'Ref' },
    { key: 'accountNo', label: 'Account' },
    { key: 'type', label: 'Type', value: (t) => String(t.type).replace('_', ' ') },
    { key: 'narration', label: 'Narration' },
    { key: 'direction', label: 'Dr/Cr', type: 'badge' },
    { key: 'amount', label: 'Amount', type: 'money' },
    { key: 'staffName', label: 'By' },
  ];
}

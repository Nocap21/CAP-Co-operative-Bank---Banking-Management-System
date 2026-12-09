import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { downloadCsv } from '../../../core/utils';
import { StatusBadge } from '../status-badge/status-badge';

export interface Column {
  key: string;
  label: string;
  type?: 'text' | 'money' | 'date' | 'datetime' | 'badge' | 'number';
  align?: 'left' | 'right' | 'center';
  /** Compute the cell value when it is not simply row[key]. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value?: (row: any) => unknown;
}

@Component({
  selector: 'app-data-table',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, StatusBadge],
  templateUrl: './data-table.html',
  styleUrl: './data-table.css',
})
export class DataTable {
  columns = input.required<Column[]>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rows = input.required<readonly any[]>();
  pageSize = input(10);
  searchable = input(true);
  clickable = input(false);
  exportName = input('');
  emptyText = input('No records found.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rowClick = output<any>();

  query = signal('');
  page = signal(1);
  sortKey = signal<string | null>(null);
  sortDir = signal<1 | -1>(1);

  private prepared = computed(() =>
    this.rows().map((row) => ({
      row,
      cells: this.columns().map((c) => (c.value ? c.value(row) : row[c.key])),
    })),
  );

  filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    let list = this.prepared();
    if (q) list = list.filter((p) => p.cells.some((v) => String(v ?? '').toLowerCase().includes(q)));
    const key = this.sortKey();
    if (key) {
      const idx = this.columns().findIndex((c) => c.key === key);
      const dir = this.sortDir();
      list = [...list].sort((a, b) => {
        const x = a.cells[idx];
        const y = b.cells[idx];
        if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
        return String(x ?? '').localeCompare(String(y ?? '')) * dir;
      });
    }
    return list;
  });

  pages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize())));
  current = computed(() => Math.min(this.page(), this.pages()));
  view = computed(() => {
    const p = this.current();
    return this.filtered().slice((p - 1) * this.pageSize(), p * this.pageSize());
  });

  alignOf(c: Column): string {
    return c.align ?? (c.type === 'money' || c.type === 'number' ? 'right' : 'left');
  }

  onSearch(v: string): void {
    this.query.set(v);
    this.page.set(1);
  }

  setSort(c: Column): void {
    if (this.sortKey() === c.key) this.sortDir.update((d) => (d === 1 ? -1 : 1));
    else {
      this.sortKey.set(c.key);
      this.sortDir.set(1);
    }
  }

  exportCsv(): void {
    const header = this.columns().map((c) => c.label);
    const body = this.filtered().map((p) => p.cells.map((v) => (v == null ? '' : String(v))));
    downloadCsv(`${this.exportName()}.csv`, [header, ...body]);
  }
}

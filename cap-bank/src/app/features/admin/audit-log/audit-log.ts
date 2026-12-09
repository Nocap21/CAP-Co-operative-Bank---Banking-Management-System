import { Component, inject } from '@angular/core';
import { AuditService } from '../../../core/services/audit.service';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-audit-log',
  imports: [PageHeader, DataTable],
  templateUrl: './audit-log.html',
  styleUrl: './audit-log.css',
})
export class AuditLog {
  protected audit = inject(AuditService);
  columns: Column[] = [
    { key: 'date', label: 'When', type: 'datetime' },
    { key: 'actor', label: 'Staff' },
    { key: 'action', label: 'Action', value: (e) => String(e.action).replace(/_/g, ' ') },
    { key: 'details', label: 'Details' },
  ];
}

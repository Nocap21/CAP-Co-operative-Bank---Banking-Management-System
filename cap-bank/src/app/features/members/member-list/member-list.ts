import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MemberService } from '../../../core/services/member.service';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-member-list',
  imports: [RouterLink, PageHeader, DataTable],
  templateUrl: './member-list.html',
  styleUrl: './member-list.css',
})
export class MemberList {
  private members = inject(MemberService);
  private router = inject(Router);

  filter = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  filters = ['ALL', 'ACTIVE', 'INACTIVE'] as const;

  rows = computed(() => this.members.items().filter((m) => this.filter() === 'ALL' || m.status === this.filter()));
  columns: Column[] = [
    { key: 'memberNo', label: 'Member no.' },
    { key: 'name', label: 'Name' },
    { key: 'phone', label: 'Phone' },
    { key: 'idType', label: 'ID', value: (m) => `${m.idType} ${m.idNumber}` },
    { key: 'shareCapital', label: 'Share capital', type: 'money' },
    { key: 'joinedOn', label: 'Joined', type: 'date' },
    { key: 'status', label: 'Status', type: 'badge' },
  ];

  open(m: { id: string }): void {
    this.router.navigate(['/members', m.id]);
  }
}

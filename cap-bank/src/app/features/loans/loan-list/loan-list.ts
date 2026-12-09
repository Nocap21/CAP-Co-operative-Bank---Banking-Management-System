import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LOAN_TYPE_LABEL, LoanStatus, LoanType } from '../../../core/models';
import { LoanService } from '../../../core/services/loan.service';
import { MemberService } from '../../../core/services/member.service';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-loan-list',
  imports: [RouterLink, PageHeader, DataTable],
  templateUrl: './loan-list.html',
  styleUrl: './loan-list.css',
})
export class LoanList {
  private loans = inject(LoanService);
  private members = inject(MemberService);
  private router = inject(Router);

  status = signal<'ALL' | LoanStatus>('ALL');
  statuses: ('ALL' | LoanStatus)[] = ['ALL', 'PENDING', 'APPROVED', 'ACTIVE', 'CLOSED', 'REJECTED'];

  rows = computed(() => this.loans.items().filter((l) => this.status() === 'ALL' || l.status === this.status()));
  count = (s: 'ALL' | LoanStatus) => (s === 'ALL' ? this.loans.items().length : this.loans.items().filter((l) => l.status === s).length);

  columns: Column[] = [
    { key: 'loanNo', label: 'Loan no.' },
    { key: 'member', label: 'Member', value: (l) => this.members.nameOf(l.memberId) },
    { key: 'type', label: 'Type', value: (l) => LOAN_TYPE_LABEL[l.type as LoanType] },
    { key: 'principal', label: 'Amount', type: 'money' },
    { key: 'rate', label: 'Rate %', type: 'number' },
    { key: 'emi', label: 'EMI', type: 'money' },
    { key: 'appliedOn', label: 'Applied', type: 'date' },
    { key: 'status', label: 'Status', type: 'badge' },
  ];

  open(l: { id: string }): void {
    this.router.navigate(['/loans', l.id]);
  }
}

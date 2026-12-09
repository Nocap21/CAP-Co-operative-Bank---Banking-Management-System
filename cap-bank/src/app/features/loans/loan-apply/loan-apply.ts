import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { fieldError } from '../../../core/form-utils';
import { LOAN_TYPE_LABEL, LoanType } from '../../../core/models';
import { AccountService } from '../../../core/services/account.service';
import { BankingService } from '../../../core/services/banking.service';
import { LoanService } from '../../../core/services/loan.service';
import { MemberService } from '../../../core/services/member.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { round2 } from '../../../core/utils';
import { FormField } from '../../../shared/components/form-field/form-field';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-loan-apply',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, PageHeader, FormField],
  templateUrl: './loan-apply.html',
  styleUrl: './loan-apply.css',
})
export class LoanApply implements OnInit {
  private fb = inject(FormBuilder);
  private banking = inject(BankingService);
  private loans = inject(LoanService);
  private accountsSvc = inject(AccountService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private settings = inject(SettingsService).settings;
  protected members = inject(MemberService);
  protected err = fieldError;

  /** From ?memberId= */
  memberId = input<string>();
  error = signal('');
  loanTypes = Object.keys(LOAN_TYPE_LABEL) as LoanType[];
  typeLabel = LOAN_TYPE_LABEL;

  form = this.fb.nonNullable.group({
    memberId: ['', Validators.required],
    accountId: ['', Validators.required],
    type: ['PERSONAL' as LoanType, Validators.required],
    principal: [100000, [Validators.required, Validators.min(5000), Validators.max(5000000)]],
    tenureMonths: [24, [Validators.required, Validators.min(6), Validators.max(360)]],
    purpose: ['', [Validators.required, Validators.minLength(3)]],
  });

  private value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  accounts = computed(() => {
    const id = this.value().memberId;
    return id ? this.accountsSvc.items().filter((a) => a.memberId === id && a.status === 'ACTIVE' && a.type !== 'RD') : [];
  });

  rate = computed(() => this.settings().loanRates[this.value().type ?? 'PERSONAL']);
  emi = computed(() => this.loans.calcEmi(Number(this.value().principal) || 0, this.rate(), Number(this.value().tenureMonths) || 0));
  total = computed(() => round2(this.emi() * (Number(this.value().tenureMonths) || 0)));

  ngOnInit(): void {
    const id = this.memberId();
    if (id) this.form.controls.memberId.setValue(id);
    this.form.controls.memberId.valueChanges.subscribe(() => this.form.controls.accountId.setValue(''));
    this.pickFirstAccount();
    this.form.controls.memberId.valueChanges.subscribe(() => this.pickFirstAccount());
  }

  private pickFirstAccount(): void {
    const first = this.accounts()[0];
    if (first && !this.form.controls.accountId.value) this.form.controls.accountId.setValue(first.id);
  }

  submit(): void {
    this.error.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const r = this.banking.applyLoan({ ...v, principal: Number(v.principal), tenureMonths: Number(v.tenureMonths) });
    if (!r.ok) return this.error.set(r.error ?? 'Could not submit application.');
    this.toast.success(`Application ${r.data!.loanNo} submitted for approval.`);
    this.router.navigate(['/loans', r.data!.id]);
  }
}

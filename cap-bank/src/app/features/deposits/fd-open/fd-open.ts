import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { fieldError } from '../../../core/form-utils';
import { AccountService } from '../../../core/services/account.service';
import { BankingService } from '../../../core/services/banking.service';
import { DepositService } from '../../../core/services/deposit.service';
import { MemberService } from '../../../core/services/member.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormField } from '../../../shared/components/form-field/form-field';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-fd-open',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, PageHeader, FormField],
  templateUrl: './fd-open.html',
  styleUrl: './fd-open.css',
})
export class FdOpen implements OnInit {
  private fb = inject(FormBuilder);
  private banking = inject(BankingService);
  private fds = inject(DepositService);
  private accountsSvc = inject(AccountService);
  private settings = inject(SettingsService);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected members = inject(MemberService);
  protected err = fieldError;

  /** From ?memberId= */
  memberId = input<string>();
  error = signal('');

  form = this.fb.nonNullable.group({
    memberId: ['', Validators.required],
    accountId: ['', Validators.required],
    principal: [10000, [Validators.required, Validators.min(5000)]],
    tenureMonths: [12, [Validators.required, Validators.min(6), Validators.max(120)]],
  });

  private value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  accounts = computed(() => {
    const id = this.value().memberId;
    return id ? this.accountsSvc.items().filter((a) => a.memberId === id && a.status === 'ACTIVE' && a.type !== 'RD') : [];
  });
  rate = computed(() => this.settings.fdRateFor(Number(this.value().tenureMonths) || 0));
  maturity = computed(() => this.fds.maturityAmount(Number(this.value().principal) || 0, this.rate(), Number(this.value().tenureMonths) || 0));

  ngOnInit(): void {
    const id = this.memberId();
    if (id) this.form.controls.memberId.setValue(id);
    this.form.controls.memberId.valueChanges.subscribe(() => {
      this.form.controls.accountId.setValue('');
      queueMicrotask(() => this.pickFirst());
    });
    this.pickFirst();
  }

  private pickFirst(): void {
    const first = this.accounts()[0];
    if (first && !this.form.controls.accountId.value) this.form.controls.accountId.setValue(first.id);
  }

  submit(): void {
    this.error.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const r = this.banking.openFd({ ...v, principal: Number(v.principal), tenureMonths: Number(v.tenureMonths) });
    if (!r.ok) return this.error.set(r.error ?? 'Could not open the deposit.');
    this.toast.success(`Fixed deposit ${r.data!.fdNo} opened.`);
    this.router.navigate(['/deposits']);
  }
}

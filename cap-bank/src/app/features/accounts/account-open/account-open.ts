import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { fieldError } from '../../../core/form-utils';
import { ACCOUNT_TYPE_LABEL, AccountType } from '../../../core/models';
import { BankingService } from '../../../core/services/banking.service';
import { MemberService } from '../../../core/services/member.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormField } from '../../../shared/components/form-field/form-field';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-account-open',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, PageHeader, FormField],
  templateUrl: './account-open.html',
  styleUrl: './account-open.css',
})
export class AccountOpen implements OnInit {
  private fb = inject(FormBuilder);
  private banking = inject(BankingService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private settings = inject(SettingsService).settings;
  protected members = inject(MemberService);
  protected err = fieldError;

  /** From ?memberId= */
  memberId = input<string>();
  error = signal('');
  types: AccountType[] = ['SAVINGS', 'CURRENT', 'RD'];
  typeLabel = ACCOUNT_TYPE_LABEL;

  form = this.fb.nonNullable.group({
    memberId: ['', Validators.required],
    type: ['SAVINGS' as AccountType, Validators.required],
    opening: [0, [Validators.required, Validators.min(0)]],
    rdInstallment: [0],
  });

  private typeValue = toSignal(this.form.controls.type.valueChanges, { initialValue: 'SAVINGS' as AccountType });
  minimum = computed(() => this.settings().minBalance[this.typeValue()]);
  isRd = computed(() => this.typeValue() === 'RD');

  ngOnInit(): void {
    const id = this.memberId();
    if (id) this.form.controls.memberId.setValue(id);
  }

  submit(): void {
    this.error.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const r = this.banking.openAccount(v.memberId, v.type, Number(v.opening), v.type === 'RD' ? Number(v.rdInstallment) : undefined);
    if (!r.ok) return this.error.set(r.error ?? 'Could not open account.');
    this.toast.success(`Account ${r.data!.accountNo} opened.`);
    this.router.navigate(['/accounts', r.data!.id]);
  }
}

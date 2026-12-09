import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LOAN_TYPE_LABEL, LoanType } from '../../../core/models';
import { fieldError } from '../../../core/form-utils';
import { AuditService } from '../../../core/services/audit.service';
import { BankingService } from '../../../core/services/banking.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormField } from '../../../shared/components/form-field/form-field';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-settings',
  imports: [ReactiveFormsModule, PageHeader, FormField],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {
  private fb = inject(FormBuilder);
  private service = inject(SettingsService);
  private banking = inject(BankingService);
  private audit = inject(AuditService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  protected err = fieldError;

  loanTypes = Object.keys(LOAN_TYPE_LABEL) as LoanType[];
  typeLabel = LOAN_TYPE_LABEL;

  private rate = () => this.fb.nonNullable.control(0, [Validators.required, Validators.min(0), Validators.max(40)]);
  private money = () => this.fb.nonNullable.control(0, [Validators.required, Validators.min(0)]);

  form = this.fb.nonNullable.group({
    bankName: ['', Validators.required],
    branch: ['', Validators.required],
    ifsc: ['', Validators.required],
    savingsRate: this.rate(),
    tellerWithdrawLimit: this.money(),
    loanRates: this.fb.nonNullable.group({
      PERSONAL: this.rate(), GOLD: this.rate(), HOME: this.rate(), VEHICLE: this.rate(), AGRICULTURE: this.rate(),
    }),
    fdRates: this.fb.nonNullable.group({ upTo12: this.rate(), upTo36: this.rate(), above36: this.rate() }),
    minBalance: this.fb.nonNullable.group({ SAVINGS: this.money(), CURRENT: this.money(), RD: this.money() }),
  });

  constructor() {
    this.form.patchValue(this.service.settings());
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return this.toast.error('Please fix the highlighted fields.');
    this.service.update(this.form.getRawValue());
    this.audit.log('SETTINGS_UPDATED', 'Rates and limits changed');
    this.toast.success('Settings saved. New rates apply to new applications and deposits.');
  }

  async postInterest(): Promise<void> {
    const yes = await this.confirm.ask({
      title: 'Post savings interest?',
      message: 'Interest for this month will be credited to every active savings account that has not received it yet.',
      confirmText: 'Post interest',
    });
    if (!yes) return;
    const r = this.banking.postMonthlyInterest();
    if (r.ok) this.toast.success(`Interest posted to ${r.data!.count} accounts (₹${r.data!.total}).`);
    else this.toast.error(r.error ?? 'Not allowed.');
  }

  async resetData(): Promise<void> {
    const yes = await this.confirm.ask({
      title: 'Reset all data?',
      message: 'This erases every member, account, transaction and setting in this browser and reloads the sample data.',
      confirmText: 'Erase and reset',
      danger: true,
    });
    if (!yes) return;
    Object.keys(localStorage).filter((k) => k.startsWith('cap_')).forEach((k) => localStorage.removeItem(k));
    location.href = '/';
  }
}

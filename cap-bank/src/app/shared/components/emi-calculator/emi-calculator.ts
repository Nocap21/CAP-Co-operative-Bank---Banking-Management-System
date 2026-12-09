import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { LOAN_TYPE_LABEL, LoanType } from '../../../core/models';
import { LoanService } from '../../../core/services/loan.service';
import { SettingsService } from '../../../core/services/settings.service';
import { round2 } from '../../../core/utils';

@Component({
  selector: 'app-emi-calculator',
  imports: [CurrencyPipe],
  templateUrl: './emi-calculator.html',
  styleUrl: './emi-calculator.css',
})
export class EmiCalculator {
  private loans = inject(LoanService);
  protected settings = inject(SettingsService).settings;

  protected loanTypes = Object.keys(LOAN_TYPE_LABEL) as LoanType[];
  protected typeLabel = LOAN_TYPE_LABEL;

  principal = signal(500000);
  rate = signal(10);
  months = signal(60);

  emi = computed(() => this.loans.calcEmi(this.principal(), this.rate(), this.months()));
  total = computed(() => round2(this.emi() * this.months()));
  interest = computed(() => round2(Math.max(0, this.total() - this.principal())));
  principalPct = computed(() => (this.total() > 0 ? (this.principal() / this.total()) * 100 : 0));

  setNum(target: 'principal' | 'rate' | 'months', v: string): void {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return;
    this[target].set(n);
  }
}

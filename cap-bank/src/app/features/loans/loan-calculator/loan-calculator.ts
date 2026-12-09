import { Component } from '@angular/core';
import { EmiCalculator } from '../../../shared/components/emi-calculator/emi-calculator';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-loan-calculator',
  imports: [PageHeader, EmiCalculator],
  templateUrl: './loan-calculator.html',
  styleUrl: './loan-calculator.css',
})
export class LoanCalculator {}

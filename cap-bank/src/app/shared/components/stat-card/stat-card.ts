import { Component, input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  templateUrl: './stat-card.html',
  styleUrl: './stat-card.css',
})
export class StatCard {
  label = input.required<string>();
  value = input.required<string | number>();
  hint = input<string>('');
  icon = input<string>('');
  tone = input<'green' | 'blue' | 'amber' | 'red' | 'purple'>('green');
}

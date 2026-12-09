import { Component, computed, input } from '@angular/core';

const TONES: Record<string, string> = {
  ACTIVE: 'green', APPROVED: 'blue', PENDING: 'amber', REJECTED: 'red', FROZEN: 'red',
  INACTIVE: 'grey', CLOSED: 'grey', PREMATURE: 'amber', MATURED: 'blue', CR: 'green', DR: 'red',
  ADMIN: 'purple', MANAGER: 'blue', TELLER: 'grey', OVERDUE: 'red', PAID: 'green', DUE: 'grey',
};

@Component({
  selector: 'app-status-badge',
  templateUrl: './status-badge.html',
  styleUrl: './status-badge.css',
})
export class StatusBadge {
  value = input.required<string>();
  tone = computed(() => TONES[this.value()] ?? 'grey');
  label = computed(() => (this.value() ?? '').replace(/_/g, ' '));
}

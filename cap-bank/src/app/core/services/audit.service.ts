import { Injectable, computed, inject } from '@angular/core';
import { Collection } from '../collection';
import { AuditEntry } from '../models';
import { nowIso, uid } from '../utils';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AuditService {
  private auth = inject(AuthService);
  private readonly col = new Collection<AuditEntry>('cap_audit');

  readonly entries = computed(() =>
    [...this.col.items()].sort((a, b) => b.date.localeCompare(a.date)),
  );

  log(action: string, details: string, date: string = nowIso()): void {
    this.col.add({
      id: uid(),
      date,
      actor: this.auth.currentStaff()?.name ?? 'System',
      action,
      details,
    });
  }
}

import { Component, inject, output, signal } from '@angular/core';
import { ROLE_LABEL } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { FormField } from '../../shared/components/form-field/form-field';
import { Modal } from '../../shared/components/modal/modal';

@Component({
  selector: 'app-topbar',
  imports: [Modal, FormField],
  templateUrl: './topbar.html',
  styleUrl: './topbar.css',
})
export class Topbar {
  protected auth = inject(AuthService);
  private toast = inject(ToastService);

  menu = output<void>();
  roleLabel = ROLE_LABEL;
  pwOpen = signal(false);
  pwError = signal('');
  today = new Date();

  changePassword(current: string, next: string, confirm: string): void {
    if (next.length < 8) return this.pwError.set('New password must be at least 8 characters.');
    if (next !== confirm) return this.pwError.set('Passwords do not match.');
    const r = this.auth.changePassword(current, next);
    if (!r.ok) return this.pwError.set(r.error ?? 'Could not change password.');
    this.pwOpen.set(false);
    this.pwError.set('');
    this.toast.success('Password changed.');
  }
}

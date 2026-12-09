import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { fieldError } from '../../../core/form-utils';
import { ROLE_LABEL, Role } from '../../../core/models';
import { AuditService } from '../../../core/services/audit.service';
import { AuthService } from '../../../core/services/auth.service';
import { StaffService } from '../../../core/services/staff.service';
import { ToastService } from '../../../core/services/toast.service';
import { Column, DataTable } from '../../../shared/components/data-table/data-table';
import { FormField } from '../../../shared/components/form-field/form-field';
import { Modal } from '../../../shared/components/modal/modal';
import { PageHeader } from '../../../shared/components/page-header/page-header';

@Component({
  selector: 'app-staff-list',
  imports: [ReactiveFormsModule, PageHeader, DataTable, Modal, FormField],
  templateUrl: './staff-list.html',
  styleUrl: './staff-list.css',
})
export class StaffList {
  private fb = inject(FormBuilder);
  private staff = inject(StaffService);
  private audit = inject(AuditService);
  private toast = inject(ToastService);
  protected auth = inject(AuthService);
  protected err = fieldError;

  roles: Role[] = ['TELLER', 'MANAGER', 'ADMIN'];
  roleLabel = ROLE_LABEL;
  rows = this.staff.items;

  addOpen = signal(false);
  addError = signal('');
  selectedId = signal<string | null>(null);
  selected = computed(() => this.staff.items().find((s) => s.id === this.selectedId()));
  isSelf = computed(() => this.selected()?.id === this.auth.currentStaff()?.id);
  newPassword = signal('');
  manageError = signal('');

  columns: Column[] = [
    { key: 'name', label: 'Name' },
    { key: 'username', label: 'Username' },
    { key: 'role', label: 'Role', type: 'badge' },
    { key: 'active', label: 'Status', type: 'badge', value: (s) => (s.active ? 'ACTIVE' : 'INACTIVE') },
    { key: 'createdOn', label: 'Created', type: 'date' },
  ];

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    username: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9._-]{3,}$/)]],
    role: ['TELLER' as Role, Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  openAdd(): void {
    this.form.reset({ name: '', username: '', role: 'TELLER', password: '' });
    this.addError.set('');
    this.addOpen.set(true);
  }

  add(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const r = this.staff.create(v.name, v.username, v.role, v.password);
    if (!r.ok) return this.addError.set(r.error ?? 'Could not add staff.');
    this.audit.log('STAFF_ADDED', `${r.data!.username} (${v.role})`);
    this.toast.success('Staff member added.');
    this.addOpen.set(false);
  }

  select(s: { id: string }): void {
    this.selectedId.set(s.id);
    this.newPassword.set('');
    this.manageError.set('');
  }

  toggleActive(): void {
    const s = this.selected();
    if (!s || this.isSelf()) return;
    this.staff.setActive(s.id, !s.active);
    this.audit.log(s.active ? 'STAFF_DISABLED' : 'STAFF_ENABLED', s.username);
    this.toast.success(s.active ? 'Staff account disabled.' : 'Staff account enabled.');
  }

  resetPassword(): void {
    const s = this.selected();
    if (!s) return;
    if (this.newPassword().length < 8) return this.manageError.set('Password must be at least 8 characters.');
    this.staff.setPassword(s.id, this.newPassword());
    this.audit.log('STAFF_PASSWORD_RESET', s.username);
    this.toast.success('Password reset.');
    this.selectedId.set(null);
  }
}

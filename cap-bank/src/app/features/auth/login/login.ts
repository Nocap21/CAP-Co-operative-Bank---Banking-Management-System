import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuditService } from '../../../core/services/audit.service';
import { AuthService } from '../../../core/services/auth.service';
import { fieldError } from '../../../core/form-utils';
import { FormField } from '../../../shared/components/form-field/form-field';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, FormField],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private audit = inject(AuditService);
  private router = inject(Router);

  protected err = fieldError;
  error = signal('');
  demo = [
    { role: 'Administrator', user: 'admin', pass: 'admin123' },
    { role: 'Branch Manager', user: 'manager', pass: 'manager123' },
    { role: 'Teller', user: 'teller', pass: 'teller123' },
  ];

  form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  fill(user: string, pass: string): void {
    this.form.setValue({ username: user, password: pass });
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { username, password } = this.form.getRawValue();
    const r = this.auth.login(username, password);
    if (!r.ok) return this.error.set(r.error ?? 'Login failed.');
    this.audit.log('LOGIN', `${username} signed in`);
    this.router.navigateByUrl('/dashboard');
  }
}

import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Result, Role, Staff } from '../models';
import { fail, ok } from '../utils';
import { StaffService } from './staff.service';

const SESSION_KEY = 'cap_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private staff = inject(StaffService);
  private router = inject(Router);

  private readonly staffId = signal<string | null>(this.loadSession());

  readonly currentStaff = computed<Staff | null>(() => {
    const id = this.staffId();
    return this.staff.items().find((s) => s.id === id && s.active) ?? null;
  });
  readonly isLoggedIn = computed(() => this.currentStaff() !== null);

  login(username: string, password: string): Result {
    const s = this.staff.byUsername(username);
    if (!s || s.password !== password) return fail('Invalid username or password.');
    if (!s.active) return fail('This staff account is disabled. Contact the administrator.');
    this.staffId.set(s.id);
    try {
      localStorage.setItem(SESSION_KEY, s.id);
    } catch {
      /* ignore */
    }
    return ok();
  }

  logout(): void {
    this.staffId.set(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    this.router.navigateByUrl('/login');
  }

  hasRole(...roles: Role[]): boolean {
    const r = this.currentStaff()?.role;
    return !!r && roles.includes(r);
  }

  /** Managers and admins can approve loans, freeze accounts and so on. */
  isSupervisor(): boolean {
    return this.hasRole('ADMIN', 'MANAGER');
  }

  changePassword(current: string, next: string): Result {
    const s = this.currentStaff();
    if (!s) return fail('Not signed in.');
    if (s.password !== current) return fail('Current password is incorrect.');
    this.staff.setPassword(s.id, next);
    return ok();
  }

  private loadSession(): string | null {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  }
}

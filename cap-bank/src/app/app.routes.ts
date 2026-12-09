import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/guards/auth.guards';

const supervisors = { roles: ['ADMIN', 'MANAGER'] };
const adminOnly = { roles: ['ADMIN'] };

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard/dashboard').then((m) => m.Dashboard) },

      { path: 'members', loadComponent: () => import('./features/members/member-list/member-list').then((m) => m.MemberList) },
      { path: 'members/new', loadComponent: () => import('./features/members/member-form/member-form').then((m) => m.MemberForm) },
      { path: 'members/:id/edit', loadComponent: () => import('./features/members/member-form/member-form').then((m) => m.MemberForm) },
      { path: 'members/:id', loadComponent: () => import('./features/members/member-detail/member-detail').then((m) => m.MemberDetail) },

      { path: 'accounts', loadComponent: () => import('./features/accounts/account-list/account-list').then((m) => m.AccountList) },
      { path: 'accounts/open', loadComponent: () => import('./features/accounts/account-open/account-open').then((m) => m.AccountOpen) },
      { path: 'accounts/:id', loadComponent: () => import('./features/accounts/account-detail/account-detail').then((m) => m.AccountDetail) },

      { path: 'counter', loadComponent: () => import('./features/counter/counter/counter').then((m) => m.Counter) },
      { path: 'day-book', loadComponent: () => import('./features/counter/day-book/day-book').then((m) => m.DayBook) },

      { path: 'loans', loadComponent: () => import('./features/loans/loan-list/loan-list').then((m) => m.LoanList) },
      { path: 'loans/new', loadComponent: () => import('./features/loans/loan-apply/loan-apply').then((m) => m.LoanApply) },
      { path: 'loans/:id', loadComponent: () => import('./features/loans/loan-detail/loan-detail').then((m) => m.LoanDetail) },
      { path: 'loan-calculator', loadComponent: () => import('./features/loans/loan-calculator/loan-calculator').then((m) => m.LoanCalculator) },

      { path: 'deposits', loadComponent: () => import('./features/deposits/fd-list/fd-list').then((m) => m.FdList) },
      { path: 'deposits/new', loadComponent: () => import('./features/deposits/fd-open/fd-open').then((m) => m.FdOpen) },

      { path: 'reports', canActivate: [roleGuard], data: supervisors, loadComponent: () => import('./features/reports/reports/reports').then((m) => m.Reports) },
      { path: 'audit', canActivate: [roleGuard], data: supervisors, loadComponent: () => import('./features/admin/audit-log/audit-log').then((m) => m.AuditLog) },
      { path: 'staff', canActivate: [roleGuard], data: adminOnly, loadComponent: () => import('./features/admin/staff-list/staff-list').then((m) => m.StaffList) },
      { path: 'settings', canActivate: [roleGuard], data: adminOnly, loadComponent: () => import('./features/admin/settings/settings').then((m) => m.Settings) },
    ],
  },
  { path: '**', redirectTo: '' },
];

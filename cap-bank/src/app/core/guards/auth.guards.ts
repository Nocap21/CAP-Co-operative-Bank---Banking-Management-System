import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const authGuard: CanActivateFn = () => {
  return inject(AuthService).isLoggedIn() ? true : inject(Router).parseUrl('/login');
};

export const guestGuard: CanActivateFn = () => {
  return inject(AuthService).isLoggedIn() ? inject(Router).parseUrl('/dashboard') : true;
};

/** Use with `data: { roles: ['ADMIN', 'MANAGER'] }` on a route. */
export const roleGuard: CanActivateFn = (route) => {
  const roles = (route.data['roles'] ?? []) as Role[];
  if (inject(AuthService).hasRole(...roles)) return true;
  inject(ToastService).error('You do not have access to that page.');
  return inject(Router).parseUrl('/dashboard');
};

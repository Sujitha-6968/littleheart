import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth';

/** Everything except the login page needs a session. */
export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(Auth).isLoggedIn() ? true : router.createUrlTree(['/login']);
};

/** Signed-in users have no reason to see the login page. */
export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(Auth).isLoggedIn() ? router.createUrlTree(['/dashboard']) : true;
};

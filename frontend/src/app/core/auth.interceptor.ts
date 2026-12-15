import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_URL } from './api';
import { Auth } from './auth';

/** Adds the JWT to every API call and signs the user out when the server says the token is no longer valid. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const token = auth.token();
  const isApi = req.url.startsWith(API_URL);

  const request = token && isApi ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      // A 401 on /auth/login just means "wrong password" – only react to expired tokens elsewhere.
      if (error.status === 401 && token && !req.url.includes('/auth/')) auth.logout();
      return throwError(() => error);
    }),
  );
};

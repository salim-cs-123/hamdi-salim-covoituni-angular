import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

// Central error handling: one place decides what the user sees for each kind of error.
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isLogin = req.url.endsWith('/auth/login');
      if (err.status === 401 && !isLogin) {
        auth.logout();
        toast.show('Session expirée, veuillez vous reconnecter.');
      } else if (err.status === 0) {
        toast.show('Serveur injoignable.');
      } else if (err.status >= 500) {
        toast.show('Erreur serveur, réessayez plus tard.');
      } else {
        toast.show(err.error?.message ?? 'Une erreur est survenue.'); // 400/403/404/409: message from the API
      }
      return throwError(() => err); // let the component react too if it wants to
    }),
  );
};

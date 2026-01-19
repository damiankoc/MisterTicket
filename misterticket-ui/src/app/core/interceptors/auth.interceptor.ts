import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';

import { AuthService } from '../auth/auth.service';
import { ToastService } from '../../shared/ui/toast.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(
    private auth: AuthService,
    private router: Router,
    private toast: ToastService
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.auth.token;

    const authReq = token
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

    return next.handle(authReq).pipe(
      catchError((err: HttpErrorResponse) => {
        // 401 : token expiré / non valide
        if (err.status === 401) {
          this.auth.logout();
          this.toast.error('Session expirée. Merci de vous reconnecter.');

          // returnUrl utile après login
          this.router.navigate(['/login'], {
            queryParams: { returnUrl: this.router.url }
          });
        }

        // 403 : pas le rôle
        if (err.status === 403) {
          this.toast.error('Accès refusé (droits insuffisants).');
        }

        if (err.status === 0) {
          this.toast.error('API indisponible. Vérifie que http://localhost:5171 tourne.');
        }

        return throwError(() => err);
      })
    );
  }
}

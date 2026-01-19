import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { ToastService } from '../../shared/ui/toast.service';

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const allowed: string[] = route.data?.['roles'] ?? [];

  // Si c'est une route role-protégée, on exige d'abord d'être connecté
  if (!auth.isLoggedIn()) {
    router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
    return false;
  }

  // Puis on vérifie les rôles
  if (allowed.length === 0) return true;

  const ok = allowed.some((r) => auth.hasRole(r));
  if (ok) return true;

  toast.error('Accès refusé.');
  router.navigate(['/not-authorized']);
  return false;
};

import { Component } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIf } from '@angular/common';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../shared/ui/toast.service';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NgIf,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  styles: [`
    .wrap { min-height: calc(100vh - 64px); display:flex; justify-content:center; align-items:flex-start; padding-top:40px; }
    mat-card { width: 420px; border-radius: 14px; }
    .row { display:flex; gap: 12px; align-items:center; }
    .spacer { flex:1; }
    .hint { margin-top: 10px; }
    .muted { color: rgba(0,0,0,.6); }
  `],
  template: `
    <div class="wrap">
      <mat-card>
        <mat-card-title style="padding: 16px 16px 0 16px;">Connexion</mat-card-title>
        <mat-card-content style="padding: 16px;">
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" style="width:100%;">
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" type="email" autocomplete="username" />
              <mat-error *ngIf="form.controls.email.invalid && form.controls.email.touched">
                Email invalide
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" style="width:100%;">
              <mat-label>Mot de passe</mat-label>
              <input matInput formControlName="password" type="password" autocomplete="current-password" />
              <mat-error *ngIf="form.controls.password.invalid && form.controls.password.touched">
                Mot de passe requis (min 6)
              </mat-error>
            </mat-form-field>

            <div class="row" style="margin-top: 10px;">
              <button mat-raised-button color="primary" type="submit" [disabled]="loading || form.invalid">
                Se connecter
              </button>

              <mat-spinner *ngIf="loading" diameter="22"></mat-spinner>
              <span class="spacer"></span>

              <a mat-button routerLink="/register">Créer un compte</a>
            </div>

            <div class="hint muted">
              Comptes seed :
              <br />clientA@misterticket.local / Client123!
              <br />orga@misterticket.local / Orga123!
              <br />admin@misterticket.local / Admin123!
            </div>
          </form>
        </mat-card-content>
      </mat-card>
    </div>
  `
})
export class LoginPage {
  loading = false;

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private toast: ToastService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { email, password } = this.form.getRawValue();
    this.loading = true;

    this.auth.login(email!, password!).subscribe({
      next: () => {
        this.loading = false;
        this.toast.info('Connecté.');

        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (returnUrl) {
          this.router.navigateByUrl(returnUrl);
          return;
        }

        // Redirection par rôle (pas une feature, juste UX)
        if (this.auth.hasRole('Admin') || this.auth.hasRole('Organisateur')) {
          this.router.navigateByUrl('/admin/events');
        } else {
          this.router.navigateByUrl('/events');
        }
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.message ?? 'Login invalide.');
      }
    });
  }
}

import { Component } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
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
    .muted { color: rgba(0,0,0,.6); }
  `],
  template: `
    <div class="wrap">
      <mat-card>
        <mat-card-title style="padding: 16px 16px 0 16px;">Créer un compte</mat-card-title>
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
              <input matInput formControlName="password" type="password" autocomplete="new-password" />
              <mat-error *ngIf="form.controls.password.invalid && form.controls.password.touched">
                Min 6 caractères
              </mat-error>
            </mat-form-field>

            <div class="row" style="margin-top: 10px;">
              <button mat-raised-button color="primary" type="submit" [disabled]="loading || form.invalid">
                S'inscrire
              </button>

              <mat-spinner *ngIf="loading" diameter="22"></mat-spinner>
              <span class="spacer"></span>

              <a mat-button routerLink="/login">J'ai déjà un compte</a>
            </div>

            <div class="muted" style="margin-top:10px;">
              Le rôle dépend de ton endpoint backend. Si ton register crée un Client par défaut, parfait.
            </div>
          </form>
        </mat-card-content>
      </mat-card>
    </div>
  `
})
export class RegisterPage {
  loading = false;

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private toast: ToastService,
    private router: Router
  ) {}

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { email, password } = this.form.getRawValue();
    this.loading = true;

    this.auth.register(email!, password!).subscribe({
      next: () => {
        this.loading = false;
        this.toast.info('Compte créé. Connecte-toi.');
        this.router.navigateByUrl('/login');
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.message ?? 'Register impossible.');
      }
    });
  }
}

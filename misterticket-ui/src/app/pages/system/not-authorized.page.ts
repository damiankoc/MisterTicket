import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';

@Component({
  standalone: true,
  imports: [RouterLink, MatCardModule, MatButtonModule],
  styles: [`
    mat-card { border-radius: 14px; max-width: 520px; margin: 40px auto; }
    .muted { color: rgba(0,0,0,.6); }
  `],
  template: `
    <mat-card>
      <mat-card-content style="padding:16px;">
        <h2 style="margin-top:0;">Accès refusé</h2>
        <p class="muted">
          Tu n’as pas les droits nécessaires pour accéder à cette page.
        </p>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <a mat-raised-button color="primary" routerLink="/events">Retour Events</a>
          <a mat-stroked-button routerLink="/login">Se connecter</a>
        </div>
      </mat-card-content>
    </mat-card>
  `
})
export class NotAuthorizedPage {}

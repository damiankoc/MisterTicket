import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiService } from '../../core/api/api.service';
import { ToastService } from '../../shared/ui/toast.service';

type EventDto = {
  id: number;
  title: string;
  startDate: string;
  basePrice: number;
  stadiumId: number;
  stadiumName?: string;
};

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    DatePipe,
    CurrencyPipe,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  styles: [`
    .header { display:flex; align-items:center; gap:12px; margin-bottom: 12px; }
    .spacer { flex: 1; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 14px;
    }
    mat-card { border-radius: 14px; }
    .muted { color: rgba(0,0,0,.6); }
    .row { display:flex; align-items:center; justify-content:space-between; gap:10px; }
  `],
  template: `
    <div class="page">
      <div class="header">
        <h2 style="margin:0;">Events</h2>
        <span class="spacer"></span>

        <button mat-stroked-button (click)="load()" [disabled]="loading">
          <mat-icon>refresh</mat-icon>
          Refresh
        </button>
      </div>

      <div *ngIf="loading" style="display:flex; gap:10px; align-items:center;">
        <mat-spinner diameter="22"></mat-spinner>
        <span class="muted">Chargement des événements...</span>
      </div>

      <div *ngIf="error" style="margin-top:10px;">
        <p style="color:#b00020; margin:0 0 8px 0;">{{ error }}</p>
        <button mat-raised-button color="primary" (click)="load()">Réessayer</button>
      </div>

      <div *ngIf="!loading && !error && events.length === 0" class="muted">
        Aucun événement.
      </div>

      <div class="grid" *ngIf="!loading && !error && events.length > 0">
        <mat-card *ngFor="let e of events">
          <mat-card-content>
            <div class="row">
              <div style="font-weight:600;">{{ e.title }}</div>
              <div class="muted">#{{ e.id }}</div>
            </div>

            <div class="muted" style="margin-top:6px;">
              {{ e.startDate | date:'dd/MM/yyyy HH:mm' }}
            </div>

            <div style="margin-top:8px;">
              <div><span class="muted">Stadium:</span> {{ e.stadiumName ?? ('#' + e.stadiumId) }}</div>
              <div><span class="muted">Base:</span> {{ e.basePrice | currency:'EUR' }}</div>
            </div>

            <div style="margin-top:12px; display:flex; gap:8px;">
              <a mat-raised-button color="primary" [routerLink]="['/events', e.id]">
                Ouvrir
              </a>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `
})
export class EventsListPage implements OnInit {
  events: EventDto[] = [];
  loading = false;
  error = '';

  constructor(private api: ApiService, private toast: ToastService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';

    this.api.get<EventDto[]>('/events').subscribe({
      next: (r) => {
        this.events = (r ?? []).slice().sort((a, b) => a.startDate.localeCompare(b.startDate));
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message ?? err?.message ?? 'Erreur API /events';
        this.toast.error('Impossible de charger les événements.');
      }
    });
  }
}

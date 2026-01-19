import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';

import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiService } from '../../core/api/api.service';
import { ToastService } from '../../shared/ui/toast.service';
import { SignalRService } from '../../core/realtime/signalr.service';

type EventStatsDto = {
  eventId: number;
  totalSeats: number;
  freeSeats: number;
  tempSeats: number;
  soldSeats: number;
  revenuePaid: number;
  revenueReserved: number;
  revenueMax: number;
  occupancyPct: number; // 0..100
};

type DashboardRowDto = {
  eventId: number;
  title: string;
  startDate: string;
  stadiumName: string;
  stats: EventStatsDto;
};

type OrganizerDashboardDto = {
  eventsCount: number;
  totalRevenuePaid: number;
  totalRevenuePotential: number; // paid + reserved (selon ton backend)
  events: DashboardRowDto[];
};

@Component({
  standalone: true,
  selector: 'app-admin-dashboard',
  imports: [
    CommonModule,
    DatePipe,
    CurrencyPipe,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  styles: [`
    mat-card { border-radius: 14px; }
    .header { display:flex; align-items:center; gap:12px; margin-bottom: 12px; flex-wrap: wrap; }
    .spacer { flex: 1; }
    .muted { color: rgba(0,0,0,.65); }
    .cards { display:grid; grid-template-columns: repeat(3, minmax(220px, 1fr)); gap: 12px; margin-bottom: 12px; }
    @media (max-width: 980px) { .cards { grid-template-columns: 1fr; } }
    .kpi { display:flex; align-items:flex-end; justify-content:space-between; gap: 12px; }
    .kpi .value { font-size: 26px; font-weight: 700; line-height: 1; }
    .kpi .label { font-size: 13px; }
    table { width: 100%; }
    .pill {
      display:inline-flex; align-items:center; gap:6px;
      padding: 4px 10px; border-radius: 999px;
      background: rgba(0,0,0,.06);
      font-size: 12px;
      white-space: nowrap;
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(0,0,0,.35); }
    .dot.ok { background: #2e7d32; }
    .dot.mid { background: #f9a825; }
  `],
  template: `
    <div class="page">
      <div class="header">
        <div>
          <h2 style="margin:0;">Dashboard</h2>
          <div class="muted">Admin / Organisateur - stats live</div>
        </div>

        <span class="spacer"></span>

        <button mat-stroked-button (click)="refresh()" [disabled]="loading">
          <mat-icon>refresh</mat-icon>
          Refresh
        </button>
      </div>

      <div *ngIf="loading" style="display:flex; gap:10px; align-items:center; margin: 10px 0;">
        <mat-spinner diameter="22"></mat-spinner>
        <span class="muted">Chargement...</span>
      </div>

      <p *ngIf="error" style="color:#b00020;">{{ error }}</p>

      <div class="cards" *ngIf="!loading && !error">
        <mat-card>
          <mat-card-content class="kpi">
            <div>
              <div class="label muted">Événements</div>
              <div class="value">{{ dashboard?.eventsCount ?? 0 }}</div>
            </div>
            <span class="pill"><span class="dot ok"></span> Actifs</span>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-content class="kpi">
            <div>
              <div class="label muted">Revenus payés</div>
              <div class="value">{{ (dashboard?.totalRevenuePaid ?? 0) | currency:'EUR' }}</div>
            </div>
            <span class="pill"><span class="dot ok"></span> Sold</span>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-content class="kpi">
            <div>
              <div class="label muted">Potentiel (payé + réservé)</div>
              <div class="value">{{ (dashboard?.totalRevenuePotential ?? 0) | currency:'EUR' }}</div>
            </div>
            <span class="pill"><span class="dot mid"></span> Live</span>
          </mat-card-content>
        </mat-card>
      </div>

      <mat-card *ngIf="!loading && !error">
        <mat-card-content>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
            <h3 style="margin:0;">Événements & stats</h3>
            <span class="muted" *ngIf="dashboard?.events?.length">
              {{ dashboard?.events?.length }} ligne(s)
            </span>
          </div>

          <div *ngIf="!dashboard?.events?.length" class="muted" style="margin-top:10px;">
            Aucun événement.
          </div>

          <table mat-table [dataSource]="dashboard?.events ?? []" class="mat-elevation-z0" *ngIf="dashboard?.events?.length">

            <ng-container matColumnDef="title">
              <th mat-header-cell *matHeaderCellDef>Event</th>
              <td mat-cell *matCellDef="let r">
                <div style="font-weight:600;">{{ r.title }}</div>
                <div class="muted" style="font-size:12px;">
                  {{ r.stadiumName }} • {{ r.startDate | date:'dd/MM/yyyy HH:mm' }}
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="occupancy">
              <th mat-header-cell *matHeaderCellDef>Remplissage</th>
              <td mat-cell *matCellDef="let r">
                <span class="pill">
                  <span class="dot" [class.ok]="r.stats.occupancyPct >= 70" [class.mid]="r.stats.occupancyPct >= 30 && r.stats.occupancyPct < 70"></span>
                  {{ r.stats.occupancyPct }}%
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="seats">
              <th mat-header-cell *matHeaderCellDef>Sièges</th>
              <td mat-cell *matCellDef="let r">
                <span class="pill">Total: {{ r.stats.totalSeats }}</span>
                <span class="pill">Free: {{ r.stats.freeSeats }}</span>
                <span class="pill">Temp: {{ r.stats.tempSeats }}</span>
                <span class="pill">Sold: {{ r.stats.soldSeats }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="revenue">
              <th mat-header-cell *matHeaderCellDef>Revenus</th>
              <td mat-cell *matCellDef="let r">
                <div><b>Payé:</b> {{ r.stats.revenuePaid | currency:'EUR' }}</div>
                <div class="muted" style="font-size:12px;">
                  Réservé: {{ r.stats.revenueReserved | currency:'EUR' }} • Max: {{ r.stats.revenueMax | currency:'EUR' }}
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef style="width:140px;">Actions</th>
              <td mat-cell *matCellDef="let r">
                <button mat-icon-button color="primary" (click)="forceRefreshRow(r.eventId)" aria-label="refresh-row">
                  <mat-icon>sync</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols;"></tr>
          </table>
        </mat-card-content>
      </mat-card>
    </div>
  `,
})
export class AdminDashboardPage implements OnInit, OnDestroy {
  dashboard: OrganizerDashboardDto | null = null;

  cols = ['title', 'occupancy', 'seats', 'revenue', 'actions'];

  loading = false;
  error = '';

  private seatsHandler = (eventId: number) => this.scheduleRefresh(eventId);
  private refreshTimers = new Map<number, any>();
  private refreshing = new Set<number>();

  constructor(
    private api: ApiService,
    private toast: ToastService,
    private signalR: SignalRService
  ) {}

  ngOnInit(): void {
    // live updates
    this.signalR.onSeatsUpdated((eventId) => this.seatsHandler(eventId));
    this.refresh();
  }

  ngOnDestroy(): void {
    this.signalR.offSeatsUpdated((eventId) => this.seatsHandler(eventId));

    // cleanup timers
    for (const t of this.refreshTimers.values()) clearTimeout(t);
    this.refreshTimers.clear();

    // leave groups (best effort)
    const ids = (this.dashboard?.events ?? []).map(e => e.eventId);
    for (const id of ids) {
      this.signalR.leaveEventGroup(id).catch(() => {});
    }
  }

  refresh(): void {
    this.loading = true;
    this.error = '';

    // leave previous groups (best effort)
    const oldIds = (this.dashboard?.events ?? []).map(e => e.eventId);
    for (const id of oldIds) {
      this.signalR.leaveEventGroup(id).catch(() => {});
    }

    this.api.get<OrganizerDashboardDto>('/events/dashboard').subscribe({
      next: async (dto) => {
        this.dashboard = dto ?? { eventsCount: 0, totalRevenuePaid: 0, totalRevenuePotential: 0, events: [] };
        this.loading = false;

        // join groups to receive live updates per event
        const ids = (this.dashboard.events ?? []).map(e => e.eventId);
        for (const id of ids) {
          try { await this.signalR.joinEventGroup(id); } catch { /* fallback HTTP only */ }
        }
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message ?? err?.message ?? 'Erreur API /events/dashboard';
        this.toast.error('Impossible de charger le dashboard.');
      },
    });
  }

  forceRefreshRow(eventId: number) {
    this.refreshEventStats(eventId);
  }

  private scheduleRefresh(eventId: number) {
    // throttle: si beaucoup d’updates, on ne refait pas 50 requêtes
    if (this.refreshTimers.has(eventId)) return;

    const t = setTimeout(() => {
      this.refreshTimers.delete(eventId);
      this.refreshEventStats(eventId);
    }, 400);

    this.refreshTimers.set(eventId, t);
  }

  private refreshEventStats(eventId: number) {
    if (!this.dashboard?.events?.length) return;
    if (this.refreshing.has(eventId)) return;

    this.refreshing.add(eventId);

    this.api.get<EventStatsDto>(`/events/${eventId}/stats`).subscribe({
      next: (stats) => {
        this.refreshing.delete(eventId);
        if (!stats) return;

        const idx = this.dashboard!.events.findIndex(e => e.eventId === eventId);
        if (idx === -1) return;

        // update row stats
        this.dashboard!.events[idx] = { ...this.dashboard!.events[idx], stats };

        // recompute totals (simple)
        let paid = 0;
        let potential = 0;
        for (const e of this.dashboard!.events) {
          paid += (e.stats?.revenuePaid ?? 0);
          potential += ((e.stats?.revenuePaid ?? 0) + (e.stats?.revenueReserved ?? 0));
        }
        this.dashboard!.totalRevenuePaid = paid;
        this.dashboard!.totalRevenuePotential = potential;
      },
      error: () => {
        this.refreshing.delete(eventId);
        // silencieux (évite spam)
      }
    });
  }
}

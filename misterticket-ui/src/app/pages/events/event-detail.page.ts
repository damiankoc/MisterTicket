import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiService } from '../../core/api/api.service';
import { SignalRService } from '../../core/realtime/signalr.service';
import { ToastService } from '../../shared/ui/toast.service';
import { AuthService } from '../../core/auth/auth.service';

import { SeatMapComponent, SeatDto } from './seat-map.component';

type EventDto = {
  id: number;
  title: string;
  startDate: string;
  basePrice: number;
  stadiumId: number;
  stadiumName?: string;
};

type ReservationDto = {
  id: number;
  status: any;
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
    MatProgressSpinnerModule,
    SeatMapComponent,
  ],
  styles: [`
    .header { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    .muted { color: rgba(0,0,0,.6); }
    mat-card { border-radius: 14px; }
    .actions { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
  `],
  template: `
    <div class="page">
      <a routerLink="/events">← Back</a>

      <div *ngIf="loading" style="display:flex; gap:10px; align-items:center; margin-top:10px;">
        <mat-spinner diameter="22"></mat-spinner>
        <span class="muted">Chargement...</span>
      </div>

      <p *ngIf="error" style="color:#b00020;">{{ error }}</p>

      <mat-card *ngIf="event && !loading" style="margin-top:10px;">
        <mat-card-content>
          <div class="header">
            <div>
              <h2 style="margin:0;">{{ event.title }}</h2>
              <div class="muted">
                {{ event.startDate | date:'dd/MM/yyyy HH:mm' }} •
                {{ event.stadiumName ?? ('Stadium #' + event.stadiumId) }} •
                Base: {{ event.basePrice | currency:'EUR' }}
              </div>
            </div>

            <div class="actions">
              <a mat-stroked-button routerLink="/my-reservations" *ngIf="isClient">My reservations</a>
              <button mat-stroked-button (click)="loadSeats()" [disabled]="loadingSeats">
                Refresh seats
              </button>
            </div>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card *ngIf="reservationId" style="margin-top:12px;">
        <mat-card-content class="actions">
          <div>
            <b>Reservation #{{ reservationId }}</b>
            <span class="muted"> • status: {{ reservationStatus }}</span>
          </div>

          <span style="flex:1;"></span>

          <button mat-raised-button color="primary"
            *ngIf="canPay"
            (click)="pay()"
            [disabled]="paying">
            Pay
          </button>

          <button mat-stroked-button
            *ngIf="canDownload"
            (click)="downloadTicket()">
            Ticket PDF
          </button>
        </mat-card-content>
      </mat-card>

      <div style="margin-top:12px;" *ngIf="!loading && !error">
        <app-seat-map
          [seats]="seats"
          [reserveDisabled]="!isClient || reserving"
          [clearSelectionSignal]="clearSelectionSignal"
          (reserve)="createReservation($event)">
        </app-seat-map>

        <p class="muted" style="margin-top:10px;" *ngIf="!isClient">
          Pour réserver, connecte-toi avec un compte Client.
        </p>
      </div>
    </div>
  `
})
export class EventDetailPage implements OnInit, OnDestroy {
  eventId!: number;

  event?: EventDto;
  seats: SeatDto[] = [];

  loading = true;
  loadingSeats = false;
  error = '';

  reservationId: number | null = null;
  reservationStatus: any = null;

  reserving = false;
  paying = false;

  clearSelectionSignal = 0;

  get isClient() {
    return this.auth.hasRole('Client');
  }

  // Backend: Pending=0, Paid=1, Cancelled=2, Expired=3
  get canPay() {
    return this.isClient && this.reservationId && (this.reservationStatus === 0 || this.reservationStatus === 'Pending');
  }

  get canDownload() {
    return this.isClient && this.reservationId && (this.reservationStatus === 1 || this.reservationStatus === 'Paid');
  }

  private seatsUpdatedHandler = (eventId: number, updates: any[]) => {
    if (eventId !== this.eventId) return;
    if (!Array.isArray(updates) || updates.length === 0) return;

    const map = new Map<number, any>(
      updates.map((u: any) => [Number(u?.eventSeatId ?? u?.id), u])
    );

    let changed = 0;

    this.seats = this.seats.map((s) => {
      const u = map.get(s.eventSeatId);
      if (!u) return s;
      changed++;
      return { ...s, status: (u.status ?? s.status) };
    });

    // fallback si mismatch
    if (changed === 0) this.loadSeats();
  };

  private reservationUpdatedHandler = (reservationId: number, status: any) => {
    if (!this.reservationId) return;
    if (Number(reservationId) !== this.reservationId) return;
    this.reservationStatus = status;
  };

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    private rt: SignalRService,
    private toast: ToastService,
    private auth: AuthService
  ) {}

  ngOnInit() {
    this.eventId = Number(this.route.snapshot.paramMap.get('id'));
    this.load();

    this.rt.onSeatsUpdated(this.seatsUpdatedHandler);
    this.rt.onReservationUpdated(this.reservationUpdatedHandler);

    this.rt.joinEventGroup(this.eventId).catch(() => {});
  }

  ngOnDestroy() {
    this.rt.offSeatsUpdated(this.seatsUpdatedHandler);
    this.rt.offReservationUpdated(this.reservationUpdatedHandler);
    this.rt.leaveEventGroup(this.eventId).catch(() => {});
  }

  load() {
    this.loading = true;
    this.error = '';

    this.api.get<EventDto>(`/events/${this.eventId}`).subscribe({
      next: (e) => (this.event = e),
      error: () => (this.error = 'Erreur lors du chargement de l’event.')
    });

    this.loadSeats();
  }

  loadSeats() {
    this.loadingSeats = true;

    this.api.get<SeatDto[]>(`/events/${this.eventId}/seats`).subscribe({
      next: (s) => {
        this.seats = s ?? [];
        this.loading = false;
        this.loadingSeats = false;
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Erreur lors du chargement des sièges.';
        this.loading = false;
        this.loadingSeats = false;
      }
    });
  }

  createReservation(eventSeatIds: number[]) {
    if (!this.isClient) {
      this.toast.error('Réservation réservée aux Clients.');
      return;
    }

    this.reserving = true;
    this.reservationId = null;
    this.reservationStatus = null;

    this.api.post<ReservationDto>(`/events/${this.eventId}/reservations`, { eventSeatIds }).subscribe({
      next: (r) => {
        this.reserving = false;
        this.reservationId = r?.id ?? null;
        this.reservationStatus = r?.status ?? 0;

        this.clearSelectionSignal++;
        this.toast.info('Réservation créée (Pending).');
      },
      error: (err) => {
        this.reserving = false;
        this.toast.error(err?.error?.message ?? 'Erreur réservation.');
        this.loadSeats();
      }
    });
  }

  pay() {
    if (!this.reservationId) return;

    this.paying = true;

    this.api.post(`/reservations/${this.reservationId}/pay`, {}).subscribe({
      next: () => {
        this.paying = false;
        this.toast.info('Paiement effectué.');
        // API enverra ReservationUpdated(id,"Paid"), sinon on met une valeur cohérente
        this.reservationStatus = 'Paid';
      },
      error: (err) => {
        this.paying = false;
        this.toast.error(err?.error?.message ?? 'Pay failed');
      }
    });
  }

  downloadTicket() {
    if (!this.reservationId) return;

    this.api.download(`/reservations/${this.reservationId}/ticket.pdf`).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ticket-${this.reservationId}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
        this.toast.info('Ticket téléchargé.');
      },
      error: (err) => this.toast.error(err?.error?.message ?? 'Download failed')
    });
  }
}

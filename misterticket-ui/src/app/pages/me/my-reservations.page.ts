import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';

import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';

import { ApiService } from '../../core/api/api.service';
import { ToastService } from '../../shared/ui/toast.service';

type ReservationSeatDto = {
  eventSeatId: number;
  unitPrice: number;
  zoneName: string;
};

type ReservationDto = {
  id: number;
  eventId: number;
  status: any;
  createdAt?: string;
  expiresAt?: string;
  totalPrice?: number;
  seats?: ReservationSeatDto[];
};

@Component({
  standalone: true,
  imports: [
    CommonModule,
    CurrencyPipe,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatChipsModule,
  ],
  styles: [`
    mat-card { border-radius: 14px; }
    .muted { color: rgba(0,0,0,.65); }
    .rowActions { display:flex; gap:8px; align-items:center; justify-content:flex-end; flex-wrap:wrap; }
    table { width: 100%; }
  `],
  template: `
    <h2 style="margin:0 0 12px;">My reservations</h2>

    <div *ngIf="loading" style="display:flex; gap:10px; align-items:center; margin: 10px 0;">
      <mat-spinner diameter="22"></mat-spinner>
      <span class="muted">Chargement...</span>
    </div>

    <p *ngIf="error" style="color:#b00020;">{{ error }}</p>

    <mat-card *ngIf="!loading && !error">
      <mat-card-content>
        <div class="muted" style="margin-bottom:10px;" *ngIf="rows.length === 0">
          Aucune réservation.
        </div>

        <table mat-table [dataSource]="rows" *ngIf="rows.length > 0">

          <ng-container matColumnDef="id">
            <th mat-header-cell *matHeaderCellDef>#</th>
            <td mat-cell *matCellDef="let r">{{ r.id }}</td>
          </ng-container>

          <ng-container matColumnDef="event">
            <th mat-header-cell *matHeaderCellDef>Event</th>
            <td mat-cell *matCellDef="let r">#{{ r.eventId }}</td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let r">
              <mat-chip-set>
                <mat-chip [ngStyle]="{ 'background': statusBg(r.status), 'color': '#111827' }">
                  {{ displayStatus(r.status) }}
                </mat-chip>
              </mat-chip-set>
            </td>
          </ng-container>

          <ng-container matColumnDef="seats">
            <th mat-header-cell *matHeaderCellDef>Seats</th>
            <td mat-cell *matCellDef="let r">{{ r.seats?.length ?? 0 }}</td>
          </ng-container>

          <ng-container matColumnDef="total">
            <th mat-header-cell *matHeaderCellDef>Total</th>
            <td mat-cell *matCellDef="let r">{{ (r.totalPrice ?? 0) | currency:'EUR' }}</td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef style="text-align:right;">Actions</th>
            <td mat-cell *matCellDef="let r">
              <div class="rowActions">
                <button mat-stroked-button color="primary"
                  *ngIf="isPending(r.status)"
                  (click)="pay(r.id)"
                  [disabled]="workingId === r.id">
                  Pay
                </button>

                <button mat-stroked-button color="warn"
                  *ngIf="isPending(r.status)"
                  (click)="cancel(r.id)"
                  [disabled]="workingId === r.id">
                  Cancel
                </button>

                <button mat-stroked-button
                  *ngIf="isPaid(r.status)"
                  (click)="downloadTicket(r.id)">
                  Ticket PDF
                </button>
              </div>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols;"></tr>
        </table>
      </mat-card-content>
    </mat-card>
  `
})
export class MyReservationsPage implements OnInit {
  rows: ReservationDto[] = [];
  cols = ['id', 'event', 'status', 'seats', 'total', 'actions'];

  loading = true;
  error = '';
  workingId: number | null = null;

  constructor(private api: ApiService, private toast: ToastService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';

    this.api.get<ReservationDto[]>('/reservations/mine').subscribe({
      next: (r) => {
        this.rows = (r ?? []).slice().sort((a, b) => b.id - a.id);
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Erreur lors du chargement des réservations.';
        this.loading = false;
      }
    });
  }

  isPending(status: any) { return status === 0 || status === 'Pending'; }
  isPaid(status: any) { return status === 1 || status === 'Paid'; }
  isCancelled(status: any) { return status === 2 || status === 'Cancelled'; }
  isExpired(status: any) { return status === 3 || status === 'Expired'; }

  displayStatus(status: any): string {
    if (this.isPending(status)) return 'Pending';
    if (this.isPaid(status)) return 'Paid';
    if (this.isCancelled(status)) return 'Cancelled';
    if (this.isExpired(status)) return 'Expired';
    return String(status ?? 'Unknown');
  }

  statusBg(status: any): string {
    if (this.isPending(status)) return '#ffedd5';
    if (this.isPaid(status)) return '#dcfce7';
    if (this.isCancelled(status)) return '#fee2e2';
    if (this.isExpired(status)) return '#e5e7eb';
    return '#e5e7eb';
  }

  pay(id: number) {
    this.workingId = id;
    this.api.post(`/reservations/${id}/pay`, {}).subscribe({
      next: () => {
        this.toast.info('Paiement effectué.');
        this.workingId = null;
        this.load();
      },
      error: (err) => {
        this.toast.error(err?.error?.message ?? 'Pay failed');
        this.workingId = null;
      }
    });
  }

  cancel(id: number) {
    this.workingId = id;

    this.api.post(`/reservations/${id}/cancel`, {}).subscribe({
      next: () => {
        this.toast.info('Réservation annulée.');
        this.workingId = null;
        this.load();
      },
      error: (err) => {
        const msg =
          err?.status === 404 || err?.status === 405
            ? 'Cancel non disponible côté API (endpoint manquant).'
            : (err?.error?.message ?? 'Cancel failed');
        this.toast.error(msg);
        this.workingId = null;
      }
    });
  }

  downloadTicket(id: number) {
    this.api.download(`/reservations/${id}/ticket.pdf`).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ticket-${id}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
        this.toast.info('Ticket téléchargé.');
      },
      error: (err) => this.toast.error(err?.error?.message ?? 'Download failed')
    });
  }
}

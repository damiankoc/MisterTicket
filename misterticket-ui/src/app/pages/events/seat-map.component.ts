import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export type SeatDto = {
  eventSeatId: number;
  row: string;
  number: number | string;
  zoneName: string;
  zoneColorHex?: string | null;
  unitPrice: number;
  status: any; // 0/1/2 ou Free/TemporarilyReserved/Sold
};

@Component({
  standalone: true,
  selector: 'app-seat-map',
  imports: [CommonModule, MatCardModule, MatChipsModule, MatButtonModule, MatIconModule],
  styles: [`
    .wrap { display: grid; gap: 14px; }
    mat-card { border-radius: 14px; }

    .muted { color: rgba(0,0,0,.6); }
    .legend { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
    .dot { width:10px; height:10px; border-radius:50%; display:inline-block; }

    .zoneCard { border-left: 6px solid transparent; }
    .zoneHeader { display:flex; align-items:center; justify-content:space-between; gap:10px; }
    .zoneTitle { display:flex; align-items:center; gap:10px; font-weight:600; }

    .rows { display:grid; gap:10px; margin-top:10px; }
    .rowLine { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
    .rowLabel { width:44px; font-weight:600; color: rgba(0,0,0,.6); }

    .seatBtn {
      min-width: 46px;
      height: 34px;
      border-radius: 10px;
      border: 2px solid #cbd5e1; /* neutre */
      padding: 0 10px;
      cursor: pointer;
      display:flex;
      align-items:center;
      justify-content:center;
      gap: 6px;
      user-select: none;
      transition: transform .05s ease, filter .08s ease;
      background: #ffffff;
      color: #111827;
    }
    .seatBtn:hover { filter: brightness(0.985); }
    .seatBtn:active { transform: scale(0.98); }

    /* Statut (dominant) */
    .seatFree { background: #dcfce7; }       /* vert clair */
    .seatPending { background: #ffedd5; }    /* orange clair */
    .seatSold { background: #e5e7eb; }       /* gris clair */

    /* Sélection (bleu) : override visible */
    .seatSelected {
      background: #dbeafe !important;        /* bleu clair */
      border-color: #2563eb !important;      /* bleu */
      box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.25);
    }

    .seatDisabled { cursor: not-allowed; opacity: 0.75; }

    .bottomBar {
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .price { font-weight: 700; }
  `],
  template: `
    <div class="wrap">
      <mat-card>
        <mat-card-content>
          <div class="legend">
            <mat-chip><span class="dot" style="background:#16a34a;"></span>&nbsp;Libre</mat-chip>
            <mat-chip><span class="dot" style="background:#f59e0b;"></span>&nbsp;Réservé (temp)</mat-chip>
            <mat-chip><span class="dot" style="background:#6b7280;"></span>&nbsp;Vendu</mat-chip>
            <mat-chip><span class="dot" style="background:#2563eb;"></span>&nbsp;Sélectionné</mat-chip>
          </div>
          <div class="muted" style="margin-top:8px;">
            Couleur du siège = statut. La tribune est indiquée uniquement dans l’en-tête (pas sur les sièges).
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card *ngFor="let z of zones" class="zoneCard" [style.border-left-color]="zoneColor(z)">
        <mat-card-content>
          <div class="zoneHeader">
            <div class="zoneTitle">
              <span class="dot" [style.background]="zoneColor(z)"></span>
              <span>{{ z }}</span>
            </div>
            <span class="muted">{{ countFree(z) }} libres</span>
          </div>

          <div class="rows">
            <div class="rowLine" *ngFor="let r of rowsInZone(z)">
              <div class="rowLabel">{{ r }}</div>

              <button
                class="seatBtn"
                [class.seatFree]="isFree(seat)"
                [class.seatPending]="isPending(seat)"
                [class.seatSold]="isSold(seat)"
                [class.seatSelected]="selected.has(seat.eventSeatId)"
                [class.seatDisabled]="isDisabled(seat)"
                [disabled]="isDisabled(seat)"
                (click)="toggle(seat)"
                *ngFor="let seat of seatsInZoneRow(z, r)">

                <mat-icon style="font-size:18px; width:18px; height:18px;">
                  {{ selected.has(seat.eventSeatId) ? 'check_circle' : 'event_seat' }}
                </mat-icon>

                <span>{{ seat.number }}</span>
              </button>
            </div>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card>
        <mat-card-content>
          <div class="bottomBar">
            <div>
              <div><b>Selection</b> : {{ selectedSeats.length }} siège(s)</div>
              <div class="muted" *ngIf="selectedSeats.length > 0">
                {{ selectedSeats[0].zoneName }}<span *ngIf="multipleZones"> + autres zones</span>
              </div>
            </div>

            <div class="price">Total: {{ total }} €</div>

            <button mat-raised-button color="primary"
              (click)="reserveClicked()"
              [disabled]="selectedSeats.length === 0 || reserveDisabled">
              Réserver
            </button>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `
})
export class SeatMapComponent implements OnChanges {
  @Input({ required: true }) seats: SeatDto[] = [];
  @Input() clearSelectionSignal = 0;
  @Input() reserveDisabled = false;

  @Output() reserve = new EventEmitter<number[]>();

  selected = new Set<number>();

  ngOnChanges(changes: SimpleChanges) {
    if (changes['clearSelectionSignal'] && !changes['clearSelectionSignal'].firstChange) {
      this.selected.clear();
    }

    // Si un siège sélectionné devient non-libre, on le retire (évite incohérence)
    const byId = new Map(this.seats.map(s => [s.eventSeatId, s]));
    for (const id of Array.from(this.selected)) {
      const s = byId.get(id);
      if (!s || !this.isFree(s)) this.selected.delete(id);
    }
  }

  get zones(): string[] {
    return Array.from(new Set(this.seats.map(s => s.zoneName))).sort();
  }

  zoneColor(zoneName: string): string {
    const s = this.seats.find(x => x.zoneName === zoneName);
    return (s?.zoneColorHex && s.zoneColorHex.trim()) ? s.zoneColorHex : '#3F51B5';
  }

  rowsInZone(zone: string): string[] {
    const rows = this.seats.filter(s => s.zoneName === zone).map(s => s.row);
    return Array.from(new Set(rows)).sort();
  }

  seatsInZoneRow(zone: string, row: string): SeatDto[] {
    const toNum = (v: any) => Number(String(v).replace(/\D+/g, '')) || 0;
    return this.seats
      .filter(s => s.zoneName === zone && s.row === row)
      .slice()
      .sort((a, b) => toNum(a.number) - toNum(b.number));
  }

  countFree(zone: string): number {
    return this.seats.filter(s => s.zoneName === zone && this.isFree(s)).length;
  }

  toggle(seat: SeatDto) {
    // On empêche la sélection sur un siège non-libre (sauf si déjà sélectionné)
    if (this.isDisabled(seat) && !this.selected.has(seat.eventSeatId)) return;

    this.selected.has(seat.eventSeatId)
      ? this.selected.delete(seat.eventSeatId)
      : this.selected.add(seat.eventSeatId);
  }

  reserveClicked() {
    if (this.reserveDisabled) return;
    const ids = Array.from(this.selected);
    if (ids.length === 0) return;
    this.reserve.emit(ids);
  }

  get selectedSeats(): SeatDto[] {
    return this.seats.filter(s => this.selected.has(s.eventSeatId));
  }

  get total(): number {
    return this.selectedSeats.reduce((sum, s) => sum + (s.unitPrice ?? 0), 0);
  }

  get multipleZones(): boolean {
    return new Set(this.selectedSeats.map(s => s.zoneName)).size > 1;
  }

  isFree(s: SeatDto) { return s.status === 0 || s.status === 'Free'; }
  isPending(s: SeatDto) { return s.status === 1 || s.status === 'TemporarilyReserved'; }
  isSold(s: SeatDto) { return s.status === 2 || s.status === 'Sold'; }

  isDisabled(s: SeatDto) {
    return (!this.isFree(s)) && !this.selected.has(s.eventSeatId);
  }
}

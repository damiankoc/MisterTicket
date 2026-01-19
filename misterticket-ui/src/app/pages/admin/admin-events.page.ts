import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule, FormGroupDirective } from '@angular/forms';

import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiService } from '../../core/api/api.service';
import { ToastService } from '../../shared/ui/toast.service';

type StadiumDto = { id: number; name: string; city: string };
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
  selector: 'app-admin-events',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DatePipe,
    CurrencyPipe,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
  ],
  styles: [`
    .header { display:flex; align-items:center; gap:12px; margin-bottom: 12px; }
    .spacer { flex: 1; }
    .grid { display:grid; grid-template-columns: 460px 1fr; gap: 14px; }
    @media (max-width: 1100px) { .grid { grid-template-columns: 1fr; } }
    mat-card { border-radius: 14px; }
    .muted { color: rgba(0,0,0,.6); }
    .row { display:flex; gap:8px; flex-wrap:wrap; }
  `],
  template: `
    <div class="page">
      <div class="header">
        <h2 style="margin:0;">Admin - Events</h2>
        <span class="spacer"></span>
        <button mat-stroked-button (click)="loadAll()" [disabled]="loading">
          <mat-icon>refresh</mat-icon>
          Refresh
        </button>
      </div>

      <div *ngIf="loading" style="display:flex; gap:10px; align-items:center;">
        <mat-spinner diameter="22"></mat-spinner>
        <span class="muted">Chargement...</span>
      </div>

      <p *ngIf="error" style="color:#b00020;">{{ error }}</p>

      <div class="grid">
        <mat-card>
          <mat-card-title style="padding:16px 16px 0 16px;">
            {{ editingId ? 'Modifier un event' : 'Créer un event' }}
          </mat-card-title>
          <mat-card-content style="padding:16px;">
            <form [formGroup]="form" (ngSubmit)="save()">
              <mat-form-field appearance="outline" style="width:100%;">
                <mat-label>Title</mat-label>
                <input matInput formControlName="title" />
                <mat-error *ngIf="form.controls.title.invalid && (form.controls.title.touched || submitted)">
                  Requis (min 3)
                </mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" style="width:100%;">
                <mat-label>Start date</mat-label>
                <input matInput type="datetime-local" formControlName="startDate" />
                <mat-error *ngIf="form.controls.startDate.invalid && (form.controls.startDate.touched || submitted)">
                  Date requise
                </mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" style="width:100%;">
                <mat-label>Base price</mat-label>
                <input matInput type="number" formControlName="basePrice" />
                <mat-error *ngIf="form.controls.basePrice.invalid && (form.controls.basePrice.touched || submitted)">
                  Prix requis (>= 0)
                </mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" style="width:100%;">
                <mat-label>Stadium</mat-label>
                <mat-select formControlName="stadiumId">
                  <mat-option *ngFor="let s of stadiums" [value]="s.id">
                    {{ s.name }} ({{ s.city }})
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.controls.stadiumId.invalid && (form.controls.stadiumId.touched || submitted)">
                  Stadium requis
                </mat-error>
              </mat-form-field>

              <div class="row">
                <button mat-raised-button color="primary" type="submit" [disabled]="saving || form.invalid">
                  {{ editingId ? 'Update' : 'Create' }}
                </button>

                <button mat-stroked-button type="button" *ngIf="editingId" (click)="cancelEdit()">
                  Cancel
                </button>
              </div>

              <div *ngIf="saving" class="muted" style="margin-top:10px;">
                Enregistrement...
              </div>
            </form>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-title style="padding:16px 16px 0 16px;">Liste</mat-card-title>
          <mat-card-content style="padding:16px;">
            <table mat-table [dataSource]="events" class="mat-elevation-z0" style="width:100%;">

              <ng-container matColumnDef="id">
                <th mat-header-cell *matHeaderCellDef>ID</th>
                <td mat-cell *matCellDef="let e">#{{ e.id }}</td>
              </ng-container>

              <ng-container matColumnDef="title">
                <th mat-header-cell *matHeaderCellDef>Title</th>
                <td mat-cell *matCellDef="let e">{{ e.title }}</td>
              </ng-container>

              <ng-container matColumnDef="startDate">
                <th mat-header-cell *matHeaderCellDef>Start</th>
                <td mat-cell *matCellDef="let e">{{ e.startDate | date:'dd/MM/yyyy HH:mm' }}</td>
              </ng-container>

              <ng-container matColumnDef="stadium">
                <th mat-header-cell *matHeaderCellDef>Stadium</th>
                <td mat-cell *matCellDef="let e">{{ e.stadiumName ?? ('#' + e.stadiumId) }}</td>
              </ng-container>

              <ng-container matColumnDef="basePrice">
                <th mat-header-cell *matHeaderCellDef>Base</th>
                <td mat-cell *matCellDef="let e">{{ e.basePrice | currency:'EUR' }}</td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef style="width:140px;">Actions</th>
                <td mat-cell *matCellDef="let e">
                  <button mat-icon-button color="primary" (click)="edit(e)" aria-label="edit">
                    <mat-icon>edit</mat-icon>
                  </button>
                  <button mat-icon-button color="warn" (click)="remove(e.id)" aria-label="delete">
                    <mat-icon>delete</mat-icon>
                  </button>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="cols"></tr>
              <tr mat-row *matRowDef="let row; columns: cols;"></tr>
            </table>

            <p *ngIf="!loading && !error && events.length === 0" class="muted" style="margin-top:10px;">
              Aucun event.
            </p>
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `
})
export class AdminEventsPage implements OnInit {
  @ViewChild(FormGroupDirective) private formGroupDir?: FormGroupDirective;

  stadiums: StadiumDto[] = [];
  events: EventDto[] = [];
  cols = ['id', 'title', 'startDate', 'stadium', 'basePrice', 'actions'];

  loading = false;
  saving = false;
  error = '';

  editingId: number | null = null;
  submitted = false;

  form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    startDate: ['', [Validators.required]],
    basePrice: [0, [Validators.required, Validators.min(0)]],
    stadiumId: [null as number | null, [Validators.required]],
  });

  constructor(
    private api: ApiService,
    private toast: ToastService,
    private fb: FormBuilder
  ) {}

  ngOnInit() {
    this.loadAll();
  }

  loadAll() {
    this.loading = true;
    this.error = '';

    this.api.get<StadiumDto[]>('/stadiums').subscribe({
      next: (s) => {
        this.stadiums = (s ?? []).slice().sort((a, b) => a.name.localeCompare(b.name));
        this.loadEvents();
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message ?? err?.message ?? 'Erreur API /stadiums';
        this.toast.error('Impossible de charger les stadiums.');
      }
    });
  }

  private loadEvents() {
    this.api.get<EventDto[]>('/events').subscribe({
      next: (e) => {
        this.events = (e ?? []).slice().sort((a, b) => a.startDate.localeCompare(b.startDate));
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message ?? err?.message ?? 'Erreur API /events';
        this.toast.error('Impossible de charger les événements.');
      }
    });
  }

  private resetFormClean() {
    this.submitted = false;
    this.editingId = null;

    this.formGroupDir?.resetForm({ title: '', startDate: '', basePrice: 0, stadiumId: null });

    this.form.reset({ title: '', startDate: '', basePrice: 0, stadiumId: null });
    this.form.markAsPristine();
    this.form.markAsUntouched();
    Object.values(this.form.controls).forEach(c => {
      c.markAsPristine();
      c.markAsUntouched();
    });
  }

  save() {
    this.submitted = true;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving = true;
    const v = this.form.getRawValue();

    const start = String(v.startDate ?? '');
    const normalizedStart = start.length === 16 ? `${start}:00` : start;

    const payload = {
      title: v.title,
      startDate: normalizedStart,
      basePrice: Number(v.basePrice),
      stadiumId: v.stadiumId
    };

    const req$ = this.editingId
      ? this.api.put(`/events/${this.editingId}`, payload)
      : this.api.post('/events', payload);

    req$.subscribe({
      next: () => {
        this.saving = false;
        this.toast.info(this.editingId ? 'Event mis à jour.' : 'Event créé.');
        this.resetFormClean();
        this.loadAll();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.message ?? 'Save failed');
      }
    });
  }

  edit(e: EventDto) {
    this.editingId = e.id;
    const dt = (e.startDate ?? '').slice(0, 16);

    this.form.patchValue({
      title: e.title,
      startDate: dt,
      basePrice: e.basePrice,
      stadiumId: e.stadiumId
    });

    this.submitted = false;
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  cancelEdit() {
    this.resetFormClean();
  }

  remove(id: number) {
    const ok = window.confirm(`Supprimer l'event #${id} ?`);
    if (!ok) return;

    this.api.delete(`/events/${id}`).subscribe({
      next: () => {
        this.toast.info('Event supprimé.');
        this.loadAll();
      },
      error: (err) => this.toast.error(err?.error?.message ?? 'Delete failed')
    });
  }
}

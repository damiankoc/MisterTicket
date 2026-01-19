import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule, FormGroupDirective, FormControl } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { NgForm } from '@angular/forms';

import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiService } from '../../core/api/api.service';
import { ToastService } from '../../shared/ui/toast.service';

type StadiumDto = { id: number; name: string; city: string };

class SubmittedErrorStateMatcher implements ErrorStateMatcher {
  constructor(private isSubmitted: () => boolean) {}
  isErrorState(control: FormControl | null, form: FormGroupDirective | NgForm | null): boolean {
    const invalid = !!(control && control.invalid);
    const show = !!(control && (control.touched || this.isSubmitted()));
    return invalid && show;
  }
}

@Component({
  standalone: true,
  selector: 'app-admin-stadiums',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  styles: [`
    mat-card { border-radius: 14px; }
    .header { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom: 12px; }
    .muted { color: rgba(0,0,0,.65); }
    table { width: 100%; }
    .formGrid { display:grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    @media (max-width: 720px) { .formGrid { grid-template-columns: 1fr; } }
  `],
  template: `
    <div class="header">
      <div>
        <h2 style="margin:0;">Stadiums</h2>
        <div class="muted">Création + liste (Admin/Organisateur)</div>
      </div>
      <button mat-stroked-button (click)="load()" [disabled]="loading">
        <mat-icon>refresh</mat-icon>
        Refresh
      </button>
    </div>

    <div *ngIf="loading" style="display:flex; gap:10px; align-items:center; margin: 10px 0;">
      <mat-spinner diameter="22"></mat-spinner>
      <span class="muted">Chargement...</span>
    </div>

    <p *ngIf="error" style="color:#b00020;">{{ error }}</p>

    <mat-card>
      <mat-card-content>
        <h3 style="margin-top:0;">Create stadium</h3>

        <form [formGroup]="form" (ngSubmit)="create()" #formDir="ngForm">
          <div class="formGrid">
            <mat-form-field appearance="outline">
              <mat-label>Name</mat-label>
              <input matInput formControlName="name" [errorStateMatcher]="matcher"/>
              <mat-error *ngIf="form.controls.name.invalid && (form.controls.name.touched || submitted)">
                Requis (min 2)
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>City</mat-label>
              <input matInput formControlName="city" [errorStateMatcher]="matcher"/>
              <mat-error *ngIf="form.controls.city.invalid && (form.controls.city.touched || submitted)">
                Requis (min 2)
              </mat-error>
            </mat-form-field>
          </div>

          <div style="display:flex; gap:10px; align-items:center; margin-top: 6px;">
            <button mat-raised-button color="primary" type="submit" [disabled]="saving">
              Create
            </button>

            <button mat-stroked-button type="button" (click)="resetFormClean()" [disabled]="saving">
              Clear
            </button>

            <div *ngIf="saving" class="muted">Enregistrement…</div>
          </div>
        </form>
      </mat-card-content>
    </mat-card>

    <mat-card style="margin-top:12px;">
      <mat-card-content>
        <h3 style="margin-top:0;">List</h3>

        <table mat-table [dataSource]="rows">

          <ng-container matColumnDef="id">
            <th mat-header-cell *matHeaderCellDef>ID</th>
            <td mat-cell *matCellDef="let s">{{ s.id }}</td>
          </ng-container>

          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let s">{{ s.name }}</td>
          </ng-container>

          <ng-container matColumnDef="city">
            <th mat-header-cell *matHeaderCellDef>City</th>
            <td mat-cell *matCellDef="let s">{{ s.city }}</td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef style="text-align:right;">Actions</th>
            <td mat-cell *matCellDef="let s" style="text-align:right;">
              <button mat-stroked-button color="warn" (click)="remove(s.id)">
                Delete
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols;"></tr>
        </table>
      </mat-card-content>
    </mat-card>
  `
})
export class AdminStadiumsPage implements OnInit {
  rows: StadiumDto[] = [];
  cols = ['id', 'name', 'city', 'actions'];

  loading = true;
  saving = false;
  error = '';

  submitted = false;
  matcher = new SubmittedErrorStateMatcher(() => this.submitted);

  @ViewChild(FormGroupDirective) private formGroupDir?: FormGroupDirective;

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    city: ['', [Validators.required, Validators.minLength(2)]],
  });

  constructor(private fb: FormBuilder, private api: ApiService, private toast: ToastService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';

    this.api.get<StadiumDto[]>('/stadiums').subscribe({
      next: (r) => {
        this.rows = (r ?? []).slice().sort((a, b) => a.id - b.id);
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Load stadiums failed';
        this.loading = false;
      }
    });
  }

  resetFormClean() {
    this.submitted = false;
    this.formGroupDir?.resetForm({ name: '', city: '' });
    this.form.reset({ name: '', city: '' });

    this.form.markAsPristine();
    this.form.markAsUntouched();
    Object.values(this.form.controls).forEach(c => {
      c.markAsPristine();
      c.markAsUntouched();
    });
  }

  create() {
    this.submitted = true;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving = true;
    const payload = this.form.getRawValue();

    this.api.post('/stadiums', payload).subscribe({
      next: () => {
        this.saving = false;
        this.toast.info('Stadium créé.');
        this.resetFormClean();
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.message ?? 'Create stadium failed');
      }
    });
  }

  remove(id: number) {
    const ok = window.confirm(`Supprimer le stadium #${id} ?`);
    if (!ok) return;

    this.api.delete(`/stadiums/${id}`).subscribe({
      next: () => {
        this.toast.info('Stadium supprimé.');
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.message ?? 'Delete stadium failed')
    });
  }
}

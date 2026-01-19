import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class ToastService {
  constructor(private sb: MatSnackBar) {}

  info(message: string) {
    this.sb.open(message, 'OK', { duration: 2500 });
  }

  error(message: string) {
    this.sb.open(message, 'OK', { duration: 3500 });
  }
}

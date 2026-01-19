import { Injectable, NgZone } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

/**
 * SignalR + Angular change detection :
 * Les callbacks SignalR peuvent s'exécuter hors de la zone Angular.
 * => on force NgZone.run(...) pour que l'UI se rafraîchisse en temps réel.
 */
@Injectable({ providedIn: 'root' })
export class SignalRService {
  private connection?: signalR.HubConnection;
  private joinedEventIds = new Set<number>();

  // on centralise les handlers (plus simple à gérer + zone.run)
  private seatsHandlers = new Set<(eventId: number, updates: any[]) => void>();
  private reservationHandlers = new Set<(reservationId: number, status: any) => void>();

  constructor(private auth: AuthService, private zone: NgZone) {}

  private ensureConnection() {
    if (this.connection) return;

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(environment.hubUrl, {
        accessTokenFactory: () => this.auth.token ?? '',
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    this.connection.on('SeatsUpdated', (eventId: number, updates: any[]) => {
      // repasser dans la zone Angular
      this.zone.run(() => {
        for (const h of this.seatsHandlers) {
          try { h(eventId, updates); } catch {}
        }
      });
    });

    // API: _hub.Clients.User(userId).SendAsync("ReservationUpdated", r.Id, r.Status.ToString())
    this.connection.on('ReservationUpdated', (reservationId: number, status: any) => {
      this.zone.run(() => {
        for (const h of this.reservationHandlers) {
          try { h(reservationId, status); } catch {}
        }
      });
    });

    this.connection.onreconnected(async () => {
      // rejoin groupes après reconnexion
      for (const id of this.joinedEventIds) {
        try {
          await this.connection!.invoke('JoinEventGroup', id);
        } catch {
          // si ça rate, on reste utilisable via HTTP (fallback)
        }
      }
    });
  }

  async start(): Promise<void> {
    this.ensureConnection();
    if (!this.connection) return;

    if (this.connection.state === signalR.HubConnectionState.Connected) return;
    await this.connection.start();
  }

  async joinEventGroup(eventId: number): Promise<void> {
    this.ensureConnection();
    await this.start();
    this.joinedEventIds.add(eventId);
    await this.connection!.invoke('JoinEventGroup', eventId);
  }

  async leaveEventGroup(eventId: number): Promise<void> {
    if (!this.connection) return;
    this.joinedEventIds.delete(eventId);
    await this.connection.invoke('LeaveEventGroup', eventId);
  }

  onSeatsUpdated(handler: (eventId: number, updates: any[]) => void) {
    this.ensureConnection();
    this.seatsHandlers.add(handler);
  }

  offSeatsUpdated(handler: (eventId: number, updates: any[]) => void) {
    this.seatsHandlers.delete(handler);
  }

  onReservationUpdated(handler: (reservationId: number, status: any) => void) {
    this.ensureConnection();
    this.reservationHandlers.add(handler);
  }

  offReservationUpdated(handler: (reservationId: number, status: any) => void) {
    this.reservationHandlers.delete(handler);
  }
}

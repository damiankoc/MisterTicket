import { Injectable } from '@angular/core';
import { ApiService } from '../api/api.service';
import { BehaviorSubject, tap } from 'rxjs';
import { decodeJwtPayload, getRolesFromToken } from './jwt';

type LoginResponse = { token: string };

export type Session = {
  token: string;
  roles: string[];
  email?: string;
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private key = 'misterticket_token';
  private sessionSubject = new BehaviorSubject<Session | null>(this.readStored());

  session$ = this.sessionSubject.asObservable();

  constructor(private api: ApiService) {}

  get token(): string | null {
    return this.sessionSubject.value?.token ?? null;
  }

  get roles(): string[] {
    return this.sessionSubject.value?.roles ?? [];
  }

  get email(): string | null {
    return this.sessionSubject.value?.email ?? null;
  }

  hasRole(role: string): boolean {
    return this.roles.includes(role);
  }

  isLoggedIn(): boolean {
    return !!this.token;
  }

  login(email: string, password: string) {
    return this.api.post<LoginResponse>('/auth/login', { email, password }).pipe(
      tap((res) => this.setToken(res.token))
    );
  }

  register(email: string, password: string) {
    return this.api.post('/auth/register', { email, password });
  }

  logout() {
    localStorage.removeItem(this.key);
    this.sessionSubject.next(null);
  }

  private setToken(token: string) {
    localStorage.setItem(this.key, token);

    const roles = getRolesFromToken(token);
    const payload = decodeJwtPayload(token) ?? {};

    const email =
      payload['email'] ??
      payload['unique_name'] ??
      payload['name'] ??
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ??
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ??
      payload['sub'];

    this.sessionSubject.next({ token, roles, email });
  }

  private readStored(): Session | null {
    const token = localStorage.getItem(this.key);
    if (!token) return null;

    const payload = decodeJwtPayload(token);
    if (!payload) {
      localStorage.removeItem(this.key);
      return null;
    }

    const roles = getRolesFromToken(token);
    const email =
      payload['email'] ??
      payload['unique_name'] ??
      payload['name'] ??
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ??
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ??
      payload['sub'];

    return { token, roles, email };
  }
}

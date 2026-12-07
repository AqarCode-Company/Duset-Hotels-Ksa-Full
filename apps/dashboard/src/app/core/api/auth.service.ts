import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import type { AuthUser, GetMeResponse, LoginResponse } from '@duset/shared';
import { environment } from '../../../environments/environment';

const TOKEN_KEY = 'duset.auth.token';
const USER_KEY = 'duset.auth.user';

/**
 * The real session: POST /api/auth/login and GET /api/auth/me from the API #7
 * shipped.
 *
 * `services/auth.service.ts` stays where it is: it is the mock-shaped service
 * from the uploaded scaffold (it expects a refresh token and a permissions
 * array the API does not have) and nothing in routing uses it.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<AuthUser | null>(readStoredUser());

  readonly user = this.state.asReadonly();
  readonly signedIn = computed(() => this.state() !== null);
  readonly isStaff = computed(() => this.state()?.role === 'staff');

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  login(email: string, password: string): Observable<AuthUser> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password }).pipe(
      tap((response) => this.store(response.user, response.token)),
      map((response) => response.user),
    );
  }

  /** Confirms the stored token against the API and refreshes the account. */
  refresh(): Observable<AuthUser> {
    return this.http.get<GetMeResponse>(`${environment.apiUrl}/auth/me`).pipe(
      tap((response) => this.store(response.user, this.token ?? '')),
      map((response) => response.user),
    );
  }

  signOut(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.state.set(null);
  }

  private store(user: AuthUser, token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.state.set(user);
  }
}

function readStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

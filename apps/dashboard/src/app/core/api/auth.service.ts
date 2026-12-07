import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import type {
  AuthUser,
  ChangeEmailResponse,
  ChangePasswordResponse,
  GetMeResponse,
  LoginResponse,
} from '@duset/shared';
import { environment } from '../../../environments/environment';

const USER_KEY = 'duset.auth.user';
/** Where an earlier version kept the bearer token. Removed on sight. */
const LEGACY_TOKEN_KEY = 'duset.auth.token';

/**
 * The real session: POST /api/auth/login and GET /api/auth/me.
 *
 * The session itself is an httpOnly cookie the API sets and the browser sends
 * on its own, so nothing here can read it. What this service keeps is the
 * account's public fields (in localStorage, so the header is right before
 * /auth/me answers) and the session's CSRF token (in memory only), which the
 * interceptor sends back on every request that changes something.
 *
 * `services/auth.service.ts` stays where it is: it is the mock-shaped service
 * from the uploaded scaffold and nothing in routing uses it.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<AuthUser | null>(readStoredUser());
  private csrf: string | null = null;
  /** True once /auth/me has confirmed the cookie in this page load. */
  private verified = false;

  readonly user = this.state.asReadonly();
  readonly signedIn = computed(() => this.state() !== null);
  readonly isStaff = computed(() => this.state()?.role === 'staff');

  constructor() {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }

  /** True once /auth/me has confirmed the session in this page load. */
  get isVerified(): boolean {
    return this.verified;
  }

  /** The CSRF token for the current session, once sign-in or /auth/me has supplied it. */
  get csrfToken(): string | null {
    return this.csrf;
  }

  login(email: string, password: string): Observable<AuthUser> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password }).pipe(
      tap((response) => this.store(response.user, response.csrfToken)),
      map((response) => response.user),
    );
  }

  /** Confirms the session cookie against the API and refreshes the account. */
  refresh(): Observable<AuthUser> {
    return this.http.get<GetMeResponse>(`${environment.apiUrl}/auth/me`).pipe(
      tap((response) => this.store(response.user, response.csrfToken)),
      map((response) => response.user),
    );
  }

  /**
   * Checks the stored account against the API once per page load. A remembered
   * account with no working cookie behind it is dropped, so the guard sends the
   * person to sign in instead of showing pages that would all fail.
   */
  ensureVerified(): Observable<boolean> {
    if (!this.signedIn()) return of(false);
    if (this.verified) return of(true);
    return this.refresh().pipe(
      map(() => true),
      catchError(() => {
        this.clearLocal();
        return of(false);
      }),
    );
  }

  /** Changes the password. The API ends every older session and starts this one again. */
  changePassword(currentPassword: string, newPassword: string): Observable<AuthUser> {
    return this.http
      .post<ChangePasswordResponse>(`${environment.apiUrl}/auth/change-password`, { currentPassword, newPassword })
      .pipe(
        tap((response) => this.store(response.user, response.csrfToken)),
        map((response) => response.user),
      );
  }

  changeEmail(currentPassword: string, newEmail: string): Observable<AuthUser> {
    return this.http
      .post<ChangeEmailResponse>(`${environment.apiUrl}/auth/change-email`, { currentPassword, newEmail })
      .pipe(
        tap((response) => this.store(response.user, this.csrf)),
        map((response) => response.user),
      );
  }

  /** Ends the session here and asks the API to clear the cookie. */
  signOut(): void {
    const hadSession = this.signedIn() || this.csrf !== null;
    this.clearLocal();
    if (hadSession) {
      // Best effort: the local session is already gone, and the cookie expires by itself.
      this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe({ error: () => undefined });
    }
  }

  private clearLocal(): void {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    this.csrf = null;
    this.verified = false;
    this.state.set(null);
  }

  private store(user: AuthUser, csrfToken: string | null): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.csrf = csrfToken;
    this.verified = true;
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

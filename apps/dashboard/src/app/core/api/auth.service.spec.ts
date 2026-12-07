import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { AuthUser } from '@duset/shared';
import { AuthService } from './auth.service';

const guest: AuthUser = {
  name: 'Noura Al-Harbi',
  email: 'noura@example.com',
  phone: '+966500000000',
  memberSince: 1765000000000,
  role: 'guest',
};

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  const create = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => {
    localStorage.clear();
    create();
  });

  afterEach(() => http.verify());

  it('signs in through POST /api/auth/login and keeps the account and the CSRF token', () => {
    service.login('noura@example.com', 'correct horse').subscribe();
    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'noura@example.com', password: 'correct horse' });

    request.flush({ user: guest, csrfToken: 'csrf-1', signedInAt: 1765000000000 });

    expect(service.signedIn()).toBe(true);
    expect(service.user()?.email).toBe('noura@example.com');
    expect(service.csrfToken).toBe('csrf-1');
    expect(service.isStaff()).toBe(false);
  });

  it('never writes a token or the CSRF token to storage', () => {
    service.login('noura@example.com', 'correct horse').subscribe();
    http.expectOne('/api/auth/login').flush({ user: guest, csrfToken: 'csrf-1', signedInAt: 1765000000000 });

    const stored = JSON.stringify({ ...localStorage });
    expect(stored).not.toContain('csrf-1');
    expect(localStorage.getItem('duset.auth.token')).toBeNull();
    expect(localStorage.getItem('duset.auth.user')).toContain('noura@example.com');
  });

  it('removes a bearer token an older version left in storage', () => {
    localStorage.setItem('duset.auth.token', 'old-jwt');
    create();

    expect(localStorage.getItem('duset.auth.token')).toBeNull();
  });

  it('knows a staff account can see every reservation', () => {
    service.login('staff@example.com', 'correct horse').subscribe();
    http
      .expectOne('/api/auth/login')
      .flush({ user: { ...guest, email: 'staff@example.com', role: 'staff' }, csrfToken: 'c', signedInAt: 1765000000000 });

    expect(service.isStaff()).toBe(true);
  });

  it('clears the stored account and asks the API to clear the cookie on sign out', () => {
    service.login('noura@example.com', 'correct horse').subscribe();
    http.expectOne('/api/auth/login').flush({ user: guest, csrfToken: 'csrf-1', signedInAt: 1765000000000 });

    service.signOut();

    expect(service.signedIn()).toBe(false);
    expect(service.user()).toBeNull();
    expect(service.csrfToken).toBeNull();
    expect(localStorage.getItem('duset.auth.user')).toBeNull();
    const logout = http.expectOne('/api/auth/logout');
    expect(logout.request.method).toBe('POST');
    logout.flush(null, { status: 204, statusText: 'No Content' });
  });

  describe('ensureVerified', () => {
    it('is false without a remembered account and asks nothing', () => {
      let result: boolean | undefined;
      service.ensureVerified().subscribe((value) => (result = value));
      expect(result).toBe(false);
    });

    it('confirms a remembered account with /auth/me once, and picks up the CSRF token', () => {
      localStorage.setItem('duset.auth.user', JSON.stringify(guest));
      create();

      const results: boolean[] = [];
      service.ensureVerified().subscribe((value) => results.push(value));
      http.expectOne('/api/auth/me').flush({ user: guest, csrfToken: 'csrf-9' });
      service.ensureVerified().subscribe((value) => results.push(value));

      expect(results).toEqual([true, true]);
      expect(service.csrfToken).toBe('csrf-9');
    });

    it('drops a remembered account the API no longer accepts', () => {
      localStorage.setItem('duset.auth.user', JSON.stringify(guest));
      create();

      let result: boolean | undefined;
      service.ensureVerified().subscribe((value) => (result = value));
      http.expectOne('/api/auth/me').flush({ message: 'Your session has expired' }, { status: 401, statusText: 'Unauthorized' });

      expect(result).toBe(false);
      expect(service.signedIn()).toBe(false);
      expect(localStorage.getItem('duset.auth.user')).toBeNull();
    });
  });

  describe('account changes', () => {
    beforeEach(() => {
      service.login('noura@example.com', 'correct horse').subscribe();
      http.expectOne('/api/auth/login').flush({ user: guest, csrfToken: 'csrf-1', signedInAt: 1765000000000 });
    });

    it('changes the password and keeps the new session token it is given', () => {
      service.changePassword('correct horse', 'a brand new passphrase').subscribe();
      const request = http.expectOne('/api/auth/change-password');
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ currentPassword: 'correct horse', newPassword: 'a brand new passphrase' });

      request.flush({ user: guest, csrfToken: 'csrf-2' });

      expect(service.csrfToken).toBe('csrf-2');
      expect(service.signedIn()).toBe(true);
    });

    it('changes the email and shows the new one', () => {
      service.changeEmail('correct horse', 'new@example.com').subscribe();
      const request = http.expectOne('/api/auth/change-email');
      expect(request.request.body).toEqual({ currentPassword: 'correct horse', newEmail: 'new@example.com' });

      request.flush({ user: { ...guest, email: 'new@example.com' } });

      expect(service.user()?.email).toBe('new@example.com');
      expect(service.csrfToken).toBe('csrf-1');
    });
  });
});

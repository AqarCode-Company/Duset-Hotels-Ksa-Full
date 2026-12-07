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

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('signs in through POST /api/auth/login and keeps the session', () => {
    service.login('noura@example.com', 'correct horse').subscribe();
    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'noura@example.com', password: 'correct horse' });

    request.flush({ user: guest, token: 'jwt-token', signedInAt: 1765000000000 });

    expect(service.signedIn()).toBe(true);
    expect(service.user()?.email).toBe('noura@example.com');
    expect(service.token).toBe('jwt-token');
    expect(service.isStaff()).toBe(false);
  });

  it('knows a staff account can see every reservation', () => {
    service.login('staff@example.com', 'correct horse').subscribe();
    http
      .expectOne('/api/auth/login')
      .flush({ user: { ...guest, email: 'staff@example.com', role: 'staff' }, token: 'jwt-token', signedInAt: 1765000000000 });

    expect(service.isStaff()).toBe(true);
  });

  it('clears the stored session on sign out', () => {
    service.login('noura@example.com', 'correct horse').subscribe();
    http.expectOne('/api/auth/login').flush({ user: guest, token: 'jwt-token', signedInAt: 1765000000000 });

    service.signOut();

    expect(service.signedIn()).toBe(false);
    expect(service.user()).toBeNull();
    expect(service.token).toBeNull();
  });
});

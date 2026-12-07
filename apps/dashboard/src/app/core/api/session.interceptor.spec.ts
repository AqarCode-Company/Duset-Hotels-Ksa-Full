import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import type { AuthUser } from '@duset/shared';
import { AuthService } from './auth.service';
import { sessionInterceptor } from './session.interceptor';

const guest: AuthUser = { name: 'Noura', email: 'noura@example.com', phone: '', memberSince: 1, role: 'guest' };

describe('sessionInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([sessionInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.login('noura@example.com', 'correct horse').subscribe();
    controller.expectOne('/api/auth/login').flush({ user: guest, csrfToken: 'csrf-1', signedInAt: 1 });
  });

  afterEach(() => controller.verify());

  it('adds the CSRF token to requests that change something, and never an Authorization header', () => {
    http.post('/api/bookings/DUS-1/cancel', {}).subscribe();
    const request = controller.expectOne('/api/bookings/DUS-1/cancel');

    expect(request.request.headers.get('X-CSRF-Token')).toBe('csrf-1');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('leaves reads alone', () => {
    http.get('/api/bookings').subscribe();
    const request = controller.expectOne('/api/bookings');

    expect(request.request.headers.has('X-CSRF-Token')).toBe(false);
    request.flush({});
  });

  it('fetches a fresh CSRF token from /auth/me and retries once when the API refuses the old one', () => {
    const results: unknown[] = [];
    http.post('/api/bookings/DUS-1/cancel', {}).subscribe((value) => results.push(value));

    controller
      .expectOne('/api/bookings/DUS-1/cancel')
      .flush({ message: 'CSRF token missing or invalid' }, { status: 403, statusText: 'Forbidden' });
    controller.expectOne('/api/auth/me').flush({ user: guest, csrfToken: 'csrf-fresh' });
    const retry = controller.expectOne('/api/bookings/DUS-1/cancel');
    expect(retry.request.headers.get('X-CSRF-Token')).toBe('csrf-fresh');
    retry.flush({ booking: { id: 'DUS-1' } });

    expect(results).toEqual([{ booking: { id: 'DUS-1' } }]);
  });

  it('does not retry other 403s', () => {
    let status = 0;
    http.post('/api/bookings/DUS-1/cancel', {}).subscribe({ error: (error) => (status = error.status) });

    controller
      .expectOne('/api/bookings/DUS-1/cancel')
      .flush({ message: 'Only staff can do that' }, { status: 403, statusText: 'Forbidden' });

    expect(status).toBe(403);
  });

  it('ends the session and goes to sign-in on a 401', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    http.get('/api/bookings').subscribe({ error: () => undefined });

    controller.expectOne('/api/bookings').flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });
    controller.expectOne('/api/auth/logout').flush(null, { status: 204, statusText: 'No Content' });

    expect(auth.signedIn()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/sign-in'], jasmine.anything());
  });
});

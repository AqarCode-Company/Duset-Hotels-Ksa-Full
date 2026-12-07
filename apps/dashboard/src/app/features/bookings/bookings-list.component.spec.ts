import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import type { Booking } from '@duset/shared';
import { BookingsListComponent } from './bookings-list.component';

const booking: Booking = {
  id: 'DUS-ABC123',
  roomId: 'executive-two-bed-room',
  checkIn: '2026-02-10',
  checkOut: '2026-02-13',
  adults: 2,
  children: 0,
  guestName: 'Noura Al-Harbi',
  email: 'noura@example.com',
  phone: '+966500000000',
  arrivalTime: '18:00',
  requests: '',
  promo: null,
  nights: 3,
  ratePerNight: 640,
  subtotal: 1920,
  discount: 0,
  vat: 288,
  total: 2208,
  status: 'confirmed',
  createdAt: 1765000000000,
};

describe('BookingsListComponent', () => {
  let http: HttpTestingController;

  function signIn(role: 'guest' | 'staff'): void {
    localStorage.setItem('duset.auth.token', 'jwt-token');
    localStorage.setItem(
      'duset.auth.user',
      JSON.stringify({ name: 'Noura', email: 'noura@example.com', phone: '', memberSince: 0, role }),
    );
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [BookingsListComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists the reservations the API returns', () => {
    signIn('guest');
    const fixture = TestBed.createComponent(BookingsListComponent);
    fixture.detectChanges();

    http.expectOne('/api/bookings').flush({ bookings: [booking] });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('DUS-ABC123');
    expect(text).toContain('Noura Al-Harbi');
    expect(text).toContain('2,208 SAR');
  });

  it('shows an empty state when the account has no reservations', () => {
    signIn('guest');
    const fixture = TestBed.createComponent(BookingsListComponent);
    fixture.detectChanges();

    http.expectOne('/api/bookings').flush({ bookings: [] });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No reservations here yet.');
  });

  it('offers the all-reservations scope to staff and loads it', () => {
    signIn('staff');
    const fixture = TestBed.createComponent(BookingsListComponent);
    fixture.detectChanges();
    http.expectOne('/api/bookings').flush({ bookings: [booking] });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const all = Array.from(element.querySelectorAll('button')).find((button) =>
      (button.textContent ?? '').includes('All reservations'),
    );
    expect(all).toBeTruthy();

    all?.click();
    fixture.detectChanges();
    http.expectOne('/api/bookings?scope=all').flush({ bookings: [booking] });
    expect(fixture.componentInstance.scope()).toBe('all');
  });

  it('hides the staff scope from a guest account', () => {
    signIn('guest');
    const fixture = TestBed.createComponent(BookingsListComponent);
    fixture.detectChanges();
    http.expectOne('/api/bookings').flush({ bookings: [] });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('All reservations');
  });
});

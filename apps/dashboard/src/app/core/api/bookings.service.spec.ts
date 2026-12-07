import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { Booking } from '@duset/shared';
import { BookingsService } from './bookings.service';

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

describe('BookingsService', () => {
  let service: BookingsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BookingsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('reads your own reservations from GET /api/bookings', () => {
    let result: Booking[] | undefined;
    service.list('mine').subscribe((bookings) => (result = bookings));

    const request = http.expectOne('/api/bookings');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.has('scope')).toBe(false);

    request.flush({ bookings: [booking] });
    expect(result?.length).toBe(1);
    expect(result?.[0]?.id).toBe('DUS-ABC123');
  });

  it('asks for every reservation with scope=all for staff', () => {
    service.list('all').subscribe();
    const request = http.expectOne('/api/bookings?scope=all');
    expect(request.request.params.get('scope')).toBe('all');
    request.flush({ bookings: [] });
  });

  it('cancels through POST /api/bookings/:id/cancel', () => {
    let result: Booking | undefined;
    service.cancel('DUS-ABC123').subscribe((cancelled) => (result = cancelled));

    const request = http.expectOne('/api/bookings/DUS-ABC123/cancel');
    expect(request.request.method).toBe('POST');
    request.flush({ booking: { ...booking, status: 'cancelled' } });

    expect(result?.status).toBe('cancelled');
  });
});

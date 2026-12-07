import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import type {
  Booking,
  CancelBookingResponse,
  GetBookingResponse,
  ListBookingsResponse,
} from '@duset/shared';
import { environment } from '../../../environments/environment';

/** `mine` is the signed-in account's reservations; `all` is the staff view. */
export type BookingScope = 'mine' | 'all';

/** The reservations API from #7, read through the shared contracts. */
@Injectable({ providedIn: 'root' })
export class BookingsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/bookings`;

  list(scope: BookingScope): Observable<Booking[]> {
    const params = scope === 'all' ? new HttpParams().set('scope', 'all') : undefined;
    return this.http
      .get<ListBookingsResponse>(this.base, params ? { params } : {})
      .pipe(map((response) => response.bookings));
  }

  get(id: string): Observable<Booking> {
    return this.http
      .get<GetBookingResponse>(`${this.base}/${encodeURIComponent(id)}`)
      .pipe(map((response) => response.booking));
  }

  cancel(id: string): Observable<Booking> {
    return this.http
      .post<CancelBookingResponse>(`${this.base}/${encodeURIComponent(id)}/cancel`, {})
      .pipe(map((response) => response.booking));
  }
}

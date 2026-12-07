/**
 * Reservation endpoints. Every call needs the signed-in guest's session cookie (sent by the browser);
 * the API decides the amounts and the DUS-XXXXXX reference.
 */
import type {
  Booking,
  CancelBookingResponse,
  CreateBookingRequest,
  CreateBookingResponse,
  ListBookingsResponse,
} from '@duset/shared'
import { apiRequest } from './client'

export const createBooking = async (input: CreateBookingRequest): Promise<Booking> =>
  (await apiRequest<CreateBookingResponse>('/bookings', { method: 'POST', body: input })).booking

export const listBookings = async (): Promise<Booking[]> =>
  (await apiRequest<ListBookingsResponse>('/bookings?scope=mine', {})).bookings

export const fetchBooking = async (id: string): Promise<Booking> =>
  (await apiRequest<{ booking: Booking }>(`/bookings/${encodeURIComponent(id)}`, {})).booking

export const cancelBooking = async (id: string): Promise<Booking> =>
  (await apiRequest<CancelBookingResponse>(`/bookings/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
  })).booking

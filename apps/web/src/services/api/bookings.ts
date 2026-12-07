/**
 * Reservation endpoints. Every call needs the signed-in guest's bearer token;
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

export const createBooking = async (input: CreateBookingRequest, token: string): Promise<Booking> =>
  (await apiRequest<CreateBookingResponse>('/bookings', { method: 'POST', body: input, token })).booking

export const listBookings = async (token: string): Promise<Booking[]> =>
  (await apiRequest<ListBookingsResponse>('/bookings?scope=mine', { token })).bookings

export const fetchBooking = async (id: string, token: string): Promise<Booking> =>
  (await apiRequest<{ booking: Booking }>(`/bookings/${encodeURIComponent(id)}`, { token })).booking

export const cancelBooking = async (id: string, token: string): Promise<Booking> =>
  (await apiRequest<CancelBookingResponse>(`/bookings/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    token,
  })).booking

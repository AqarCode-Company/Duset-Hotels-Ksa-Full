export type { Room } from './domain/room.js'
export type { Booking, BookingStatus, PaymentCard } from './domain/booking.js'
export type { Guest } from './domain/guest.js'
export type { AuthUser } from './domain/auth.js'

export type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from './dto/auth.js'
export type { ListRoomsResponse, GetRoomRequest, GetRoomResponse } from './dto/rooms.js'
export type {
  CreateBookingRequest,
  CreateBookingResponse,
  ListBookingsResponse,
  CancelBookingRequest,
  CancelBookingResponse,
} from './dto/bookings.js'

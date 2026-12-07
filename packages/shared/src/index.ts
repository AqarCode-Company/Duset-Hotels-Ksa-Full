export type { Room } from './domain/room.js'
export type { Booking, BookingStatus, PaymentCard } from './domain/booking.js'
export type { Guest } from './domain/guest.js'
export type { AuthUser } from './domain/auth.js'
export type {
  Amenity,
  Attraction,
  GalleryCategory,
  GalleryImage,
  RoomCatalogItem,
} from './domain/catalog.js'

export type {
  ChangeEmailRequest,
  ChangeEmailResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
  GetMeResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from './dto/auth.js'
export type { ListRoomsResponse, GetRoomRequest, GetRoomResponse } from './dto/rooms.js'
export type {
  ListAmenitiesResponse,
  ListAttractionsResponse,
  ListGalleryResponse,
} from './dto/catalog.js'
export type {
  CreateBookingRequest,
  CreateBookingResponse,
  GetBookingResponse,
  ListBookingsResponse,
  CancelBookingRequest,
  CancelBookingResponse,
} from './dto/bookings.js'

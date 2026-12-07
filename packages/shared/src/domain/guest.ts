/**
 * The person a booking belongs to. The website keeps these three fields on the
 * booking itself (guestName, email, phone); the API can promote them to a
 * first-class record without changing the shape.
 */
export interface Guest {
  name: string
  email: string
  phone: string
}

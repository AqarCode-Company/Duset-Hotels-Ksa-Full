/**
 * The money rules for a stay.
 *
 * They are the same rules the website applies today in
 * `apps/web/src/features/booking/data/pricing.ts`, including the order of
 * rounding, so the API's total and the site's preview never differ by a halala.
 * The API is the one that decides the amount; a client's numbers are ignored.
 */
export const VAT_RATE = 0.15 // Saudi VAT
export const CURRENCY = 'SAR'

export const PROMO_CODES: Readonly<Record<string, number>> = {
  DUSET10: 0.1,
  DUSET15: 0.15,
}

export interface StayPrice {
  nights: number
  ratePerNightMinor: number
  subtotalMinor: number
  discountMinor: number
  vatMinor: number
  totalMinor: number
}

export const promoDiscountRate = (code: string | null | undefined): number =>
  PROMO_CODES[(code ?? '').trim().toUpperCase()] ?? 0

/** Whole nights between two `yyyy-mm-dd` dates. */
export const nightsBetween = (checkIn: string, checkOut: string): number =>
  Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000)

/**
 * Prices one stay in halalas.
 *
 * The arithmetic runs in major units (SAR) and is converted back at the end,
 * because that is exactly what the site does — rounding twice in a different
 * order would shift the total by a halala or two.
 */
export const priceStay = (
  ratePerNightMinor: number,
  nights: number,
  promo?: string | null,
): StayPrice => {
  const ratePerNight = ratePerNightMinor / 100
  const subtotal = ratePerNight * nights
  const discount = Math.round(subtotal * promoDiscountRate(promo))
  const taxable = subtotal - discount
  const vat = Math.round(taxable * VAT_RATE)
  const total = taxable + vat

  return {
    nights,
    ratePerNightMinor,
    subtotalMinor: Math.round(subtotal * 100),
    discountMinor: Math.round(discount * 100),
    vatMinor: Math.round(vat * 100),
    totalMinor: Math.round(total * 100),
  }
}

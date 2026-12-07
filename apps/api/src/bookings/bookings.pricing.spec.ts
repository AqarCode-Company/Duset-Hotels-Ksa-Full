import { describe, expect, it } from 'vitest'
import { nightsBetween, priceStay, promoDiscountRate } from './bookings.pricing.js'

/**
 * These numbers are what the website shows today: they come from
 * `priceBreakdown` in apps/web/src/features/booking/data/pricing.ts, which
 * rounds in major units (SAR). If the API ever drifts, these fail.
 */
describe('stay pricing', () => {
  it('prices three nights of the deluxe room with no promo', () => {
    // 395 x 3 = 1185, VAT 15% = 177.75 -> 178, total 1363
    expect(priceStay(39500, 3, null)).toEqual({
      nights: 3,
      ratePerNightMinor: 39500,
      subtotalMinor: 118500,
      discountMinor: 0,
      vatMinor: 17800,
      totalMinor: 136300,
    })
  })

  it('applies DUSET10 the way the site does', () => {
    // 1185 - 10% (118.5 -> 119) = 1066, VAT 15% = 159.9 -> 160, total 1226
    expect(priceStay(39500, 3, 'DUSET10')).toMatchObject({
      subtotalMinor: 118500,
      discountMinor: 11900,
      vatMinor: 16000,
      totalMinor: 122600,
    })
  })

  it('matches DUSET15 and ignores the case and padding of a code', () => {
    expect(promoDiscountRate(' duset15 ')).toBe(0.15)
    expect(priceStay(89000, 2, ' duset15 ')).toMatchObject({
      subtotalMinor: 178000,
      discountMinor: 26700,
      vatMinor: 22700,
      totalMinor: 174000,
    })
  })

  it('ignores an unknown code', () => {
    expect(promoDiscountRate('FREE')).toBe(0)
    expect(promoDiscountRate(null)).toBe(0)
    // 475 + VAT 71.25 -> 71 = 546; the rounding happens per line, not once at the end.
    expect(priceStay(47500, 1, 'FREE').totalMinor).toBe(54600)
  })

  it('counts whole nights between two dates', () => {
    expect(nightsBetween('2026-12-20', '2026-12-22')).toBe(2)
    expect(nightsBetween('2026-12-31', '2027-01-01')).toBe(1)
    expect(nightsBetween('2026-03-28', '2026-03-30')).toBe(2)
  })
})

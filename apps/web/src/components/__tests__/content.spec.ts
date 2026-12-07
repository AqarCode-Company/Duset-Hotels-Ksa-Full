import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import SectionHeading from '../common/SectionHeading.vue'
import {
  amenitiesFixture,
  attractionsFixture,
  galleryFixture,
  roomsFixture,
} from '../../test/fixtures/catalog'

const localeFile = (lang: string, ns: string) =>
  JSON.parse(
    readFileSync(resolve(process.cwd(), `src/i18n/locales/${lang}/${ns}.json`), 'utf-8'),
  ) as Record<string, unknown>

const namespaces = [
  'common',
  'nav',
  'footer',
  'home',
  'about',
  'rooms',
  'amenities',
  'gallery',
  'attractions',
  'contact',
  'faq',
  'legal',
  'ui',
  'auth',
  'booking',
  'dashboard',
]

const keyPaths = (value: unknown, prefix = ''): string[] => {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => keyPaths(item, `${prefix}[${index}]`))
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      keyPaths(child, prefix ? `${prefix}.${key}` : key),
    )
  }
  return [prefix]
}

describe('locale parity (en vs ar)', () => {
  it.each(namespaces)('namespace %s has identical key shapes in English and Arabic', (ns) => {
    const en = localeFile('en', ns)
    const ar = localeFile('ar', ns)
    expect(keyPaths(ar).sort()).toEqual(keyPaths(en).sort())
  })
})

describe('SectionHeading', () => {
  it('renders the eyebrow and title', () => {
    const wrapper = mount(SectionHeading, {
      props: { eyebrow: 'Rooms & Suites', title: 'Luxury rooms, made for you.' },
    })

    expect(wrapper.text()).toContain('Rooms & Suites')
    expect(wrapper.text()).toContain('Luxury rooms, made for you.')
  })
})

describe('room content (as served by the API)', () => {
  it('lists the four Duset room types with unique slugs', () => {
    expect(roomsFixture).toHaveLength(4)
    expect(new Set(roomsFixture.map((room) => room.slug)).size).toBe(4)
    for (const room of roomsFixture) {
      expect(room.image).toMatch(/^\/images\/uploads\//)
      expect(room.gallery.length).toBeGreaterThan(0)
    }
  })

  it('keeps the published slugs, including the existing typo, so old links still resolve', () => {
    expect(roomsFixture.map((room) => room.slug)).toEqual([
      'deluxe-room',
      'one-bed-room-apartment',
      'excutive-two-bed-room',
      'deluxe-two-bed-room',
    ])
  })

  it('points every referenced image at an existing file in public/', () => {
    const publicDir = resolve(process.cwd(), 'public')
    for (const room of roomsFixture) {
      for (const image of [room.image, ...room.gallery]) {
        expect(() => readFileSync(resolve(publicDir, `.${image}`))).not.toThrow()
      }
    }
  })
})

describe('content completeness', () => {
  it('ships the 10 FAQ entries from the site in both languages', () => {
    for (const lang of ['en', 'ar']) {
      const faq = localeFile(lang, 'faq') as { items: unknown[] }
      expect(faq.items).toHaveLength(10)
    }
  })

  it('serves every amenity with a name in both languages and an existing icon', () => {
    expect(amenitiesFixture).toHaveLength(20)
    const publicDir = resolve(process.cwd(), 'public')
    for (const amenity of amenitiesFixture) {
      expect(() => readFileSync(resolve(publicDir, `.${amenity.icon}`))).not.toThrow()
      expect(amenity.nameEn.length, `${amenity.slug} nameEn`).toBeGreaterThan(0)
      expect(amenity.nameAr.length, `${amenity.slug} nameAr`).toBeGreaterThan(0)
    }
  })

  it('marks the eight "every room includes" amenities, and every room carries them', () => {
    const core = amenitiesFixture.filter((amenity) => amenity.isCore)
    expect(core.map((amenity) => amenity.slug).sort()).toEqual([
      'airConditioner',
      'cableTv',
      'coffeeMachine',
      'dailyHousekeeping',
      'freeParking',
      'freeWifi',
      'refrigerator',
      'roomService',
    ])
    for (const room of roomsFixture) {
      expect(room.amenities.map((amenity) => amenity.slug).sort()).toEqual(
        core.map((amenity) => amenity.slug).sort(),
      )
    }
  })

  it('serves the 9 attractions with a name in both languages and an existing image', () => {
    expect(attractionsFixture).toHaveLength(9)
    expect(attractionsFixture.map((attraction) => attraction.slug)).toContain('cenomiMall')
    const publicDir = resolve(process.cwd(), 'public')
    for (const attraction of attractionsFixture) {
      expect(attraction.nameEn.length, `${attraction.slug} nameEn`).toBeGreaterThan(0)
      expect(attraction.nameAr.length, `${attraction.slug} nameAr`).toBeGreaterThan(0)
      expect(() => readFileSync(resolve(publicDir, `.${attraction.image}`))).not.toThrow()
    }
  })

  it('serves all gallery photos with existing local files', () => {
    const publicDir = resolve(process.cwd(), 'public')
    expect(galleryFixture).toHaveLength(5)
    for (const category of galleryFixture) {
      expect(category.images.length).toBeGreaterThan(0)
      expect(category.nameEn.length, `${category.slug} nameEn`).toBeGreaterThan(0)
      expect(category.nameAr.length, `${category.slug} nameAr`).toBeGreaterThan(0)
      for (const image of category.images) {
        expect(() => readFileSync(resolve(publicDir, `.${image.url}`))).not.toThrow()
      }
    }
  })

  it('ships the three legal documents in both languages', () => {
    for (const lang of ['en', 'ar']) {
      const legal = localeFile(lang, 'legal') as Record<string, unknown>
      for (const docKey of ['privacy-policy', 'refund-policy', 'terms-and-conditions']) {
        expect(legal[docKey], `${lang} legal.${docKey}`).toBeTruthy()
      }
    }
  })
})

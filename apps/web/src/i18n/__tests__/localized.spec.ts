import { describe, expect, it } from 'vitest'
import { otherLocale, pickLocalized, pickLocalizedList } from '../localized'

describe('locale pair mapping', () => {
  it('picks the English half for the English locale', () => {
    expect(pickLocalized('en', 'Deluxe Room', 'غرفة ديلوكس')).toBe('Deluxe Room')
  })

  it('picks the Arabic half for the Arabic locale', () => {
    expect(pickLocalized('ar', 'Deluxe Room', 'غرفة ديلوكس')).toBe('غرفة ديلوكس')
  })

  it('falls back to the other language instead of rendering an empty string', () => {
    expect(pickLocalized('ar', 'Deluxe Room', '')).toBe('Deluxe Room')
    expect(pickLocalized('en', '', 'غرفة ديلوكس')).toBe('غرفة ديلوكس')
    expect(pickLocalized('en', null, null)).toBe('')
  })

  it('maps lists with the same rule, and never mutates the API array', () => {
    const en = ['King bed', 'Business ready']
    const ar = ['سرير كينج', 'مثالية لرجال الأعمال']
    const picked = pickLocalizedList('ar', en, ar)

    expect(picked).toEqual(ar)
    expect(picked).not.toBe(ar)
    expect(pickLocalizedList('en', [], ar)).toEqual(ar)
    expect(pickLocalizedList('en', undefined, undefined)).toEqual([])
  })

  it('names the other locale, for the secondary line on a room card', () => {
    expect(otherLocale('en')).toBe('ar')
    expect(otherLocale('ar')).toBe('en')
  })
})

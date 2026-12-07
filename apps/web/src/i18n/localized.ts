/**
 * Picks one half of a bilingual API field pair.
 *
 * The API returns every user-facing string twice, as `<field>En` / `<field>Ar`.
 * Components ask for the pair and this picks the side matching the active
 * locale, so switching language re-renders from the same fetched data instead
 * of refetching. If a translation is missing the other language is used rather
 * than showing an empty string.
 */
import { useI18n } from 'vue-i18n'

export const pickLocalized = (
  locale: string,
  en: string | null | undefined,
  ar: string | null | undefined,
): string => (locale === 'ar' ? (ar || en) : (en || ar)) ?? ''

export const pickLocalizedList = (
  locale: string,
  en: readonly string[] | null | undefined,
  ar: readonly string[] | null | undefined,
): string[] => [...((locale === 'ar' ? (ar?.length ? ar : en) : (en?.length ? en : ar)) ?? [])]

/** The locale a field pair should be read from to get the "other" language. */
export const otherLocale = (locale: string): string => (locale === 'ar' ? 'en' : 'ar')

export const useLocalized = () => {
  const { locale } = useI18n()
  return {
    locale,
    pick: (en: string | null | undefined, ar: string | null | undefined) =>
      pickLocalized(locale.value, en, ar),
    pickList: (en: readonly string[] | null | undefined, ar: readonly string[] | null | undefined) =>
      pickLocalizedList(locale.value, en, ar),
    pickOther: (en: string | null | undefined, ar: string | null | undefined) =>
      pickLocalized(otherLocale(locale.value), en, ar),
  }
}

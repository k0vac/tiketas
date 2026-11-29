import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json' with { type: 'json' }
import sr from './sr.json' with { type: 'json' }

export const locales = ['sr', 'en'] as const
export type AppLocale = (typeof locales)[number]

export const defaultLocale: AppLocale = 'sr'
export const LOCALE_STORAGE_KEY = 'tiketas-locale'

export function isAppLocale(value: string | null | undefined): value is AppLocale {
  return value === 'sr' || value === 'en'
}

export function htmlLang(language: string) {
  return language.startsWith('en') ? 'en' : 'sr'
}

export function readStoredLocale(): AppLocale {
  if (typeof window === 'undefined') return defaultLocale
  const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY)
  return isAppLocale(stored) ? stored : defaultLocale
}

export function persistLocale(locale: AppLocale) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
}

void i18n.use(initReactI18next).init({
  resources: {
    sr: { translation: sr },
    en: { translation: en },
  },
  lng: defaultLocale,
  fallbackLng: defaultLocale,
  supportedLngs: [...locales],
  interpolation: { escapeValue: false },
})

export default i18n

import { useTranslation } from 'react-i18next'
import { htmlLang, persistLocale } from '#/i18n/config.ts'
import type { AppLocale } from '#/i18n/config.ts'

export default function LanguageToggle() {
  const { i18n, t } = useTranslation()
  const current: AppLocale = i18n.language.startsWith('en') ? 'en' : 'sr'

  function setLocale(locale: AppLocale) {
    persistLocale(locale)
    void i18n.changeLanguage(locale)
    document.documentElement.lang = htmlLang(locale)
  }

  return (
    <div
      className="lang-toggle flex overflow-hidden rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)]"
      role="group"
      aria-label={t('language.label')}
    >
      <button
        type="button"
        className="px-2.5 py-1.5 text-xs font-bold tracking-wide"
        data-active={current === 'sr'}
        aria-pressed={current === 'sr'}
        onClick={() => setLocale('sr')}
      >
        {t('language.sr')}
      </button>
      <button
        type="button"
        className="px-2.5 py-1.5 text-xs font-bold tracking-wide"
        data-active={current === 'en'}
        aria-pressed={current === 'en'}
        onClick={() => setLocale('en')}
      >
        {t('language.en')}
      </button>
    </div>
  )
}

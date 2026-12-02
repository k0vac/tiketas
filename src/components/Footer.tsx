import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { cinema } from '#/lib/cinema.ts'
import BrandLogo from './BrandLogo'

export default function Footer() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer clear-mobile-island mt-16 px-4 pb-12 pt-10 text-[var(--sea-ink-soft)]">
      <div className="page-wrap grid gap-8 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <BrandLogo className="mb-4 h-12 w-auto object-contain" />
          <p className="m-0 max-w-sm text-sm leading-6">
            {t('footer.blurb', {
              tagline: cinema.tagline,
              address: cinema.address,
              district: cinema.district,
            })}
          </p>
        </div>
        <div>
          <p className="island-kicker mb-3">{t('footer.visit')}</p>
          <p className="m-0 text-sm leading-7 text-[var(--sea-ink)]">
            {cinema.address}
            <br />
            {cinema.district}, {cinema.city}
            <br />
            {cinema.phone}
          </p>
        </div>
        <div>
          <p className="island-kicker mb-3">{t('footer.inside')}</p>
          <div className="flex flex-col gap-2 text-sm font-semibold">
            <Link to="/" className="text-[var(--sea-ink)] no-underline hover:text-[var(--maroon)]">
              {t('nav.nowShowing')}
            </Link>
            <Link
              to="/snacks"
              className="text-[var(--sea-ink)] no-underline hover:text-[var(--maroon)]"
            >
              {t('footer.snacks')}
            </Link>
            <Link
              to="/gift-cards"
              className="text-[var(--sea-ink)] no-underline hover:text-[var(--maroon)]"
            >
              {t('footer.gifts')}
            </Link>
            <Link
              to="/halls"
              className="text-[var(--sea-ink)] no-underline hover:text-[var(--maroon)]"
            >
              {t('footer.halls')}
            </Link>
            <Link
              to="/about"
              className="text-[var(--sea-ink)] no-underline hover:text-[var(--maroon)]"
            >
              {t('footer.about')}
            </Link>
            <Link
              to="/orders"
              className="text-[var(--sea-ink)] no-underline hover:text-[var(--maroon)]"
            >
              {t('nav.orders')}
            </Link>
          </div>
        </div>
      </div>
      <p className="page-wrap mt-10 text-xs tracking-wide text-[var(--sea-ink-soft)]">
        {t('footer.copyright', { year })}
      </p>
    </footer>
  )
}

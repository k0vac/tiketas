import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import BrandLogo from './BrandLogo'
import LanguageToggle from './LanguageToggle'
import ThemeToggle from './ThemeToggle'

export default function Header() {
  const { t } = useTranslation()

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 backdrop-blur-lg">
      <nav className="page-wrap grid grid-cols-[auto_1fr_auto] items-center gap-x-4 py-2 sm:py-2.5">
        <Link
          to="/"
          className="inline-flex h-12 w-40 items-center overflow-hidden no-underline sm:w-48"
          aria-label={t('nav.homeAria')}
        >
          <BrandLogo className="h-16 w-full origin-left scale-[1.35] object-contain object-left" />
        </Link>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-semibold">
          <Link
            to="/"
            className="nav-link"
            activeProps={{ className: 'nav-link is-active' }}
            activeOptions={{ exact: true }}
          >
            {t('nav.nowShowing')}
          </Link>
          <Link
            to="/snacks"
            className="nav-link"
            activeProps={{ className: 'nav-link is-active' }}
          >
            {t('nav.snacks')}
          </Link>
          <Link
            to="/about"
            className="nav-link"
            activeProps={{ className: 'nav-link is-active' }}
          >
            {t('nav.about')}
          </Link>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <p className="island-kicker m-0 hidden lg:block">{t('header.city')}</p>
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}

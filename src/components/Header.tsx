import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '#/lib/auth.tsx'
import BrandLogo from './BrandLogo'
import LanguageToggle from './LanguageToggle'
import ThemeToggle from './ThemeToggle'

function SiteLinks({ island = false }: { island?: boolean }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const className = island ? 'nav-link nav-island-link' : 'nav-link'

  return (
    <>
      <Link
        to="/"
        className={className}
        activeProps={{ className: 'is-active' }}
        activeOptions={{ exact: true }}
      >
        {t('nav.nowShowing')}
      </Link>
      <Link
        to="/snacks"
        className={className}
        activeProps={{ className: 'is-active' }}
      >
        {t('nav.snacks')}
      </Link>
      <Link
        to="/gift-cards"
        className={className}
        activeProps={{ className: 'is-active' }}
      >
        {t('nav.gifts')}
      </Link>
      <Link
        to="/halls"
        className={className}
        activeProps={{ className: 'is-active' }}
      >
        {t('nav.halls')}
      </Link>
      <Link
        to="/about"
        className={className}
        activeProps={{ className: 'is-active' }}
      >
        {t('nav.about')}
      </Link>
      {user ? (
        <Link
          to="/orders"
          className={className}
          activeProps={{ className: 'is-active' }}
        >
          {t('nav.orders')}
        </Link>
      ) : null}
    </>
  )
}

function BrandLink({ className }: { className: string }) {
  const { t } = useTranslation()

  return (
    <Link to="/" className={className} aria-label={t('nav.homeAria')}>
      <BrandLogo className="h-16 w-full origin-left scale-[1.35] object-contain object-left" />
    </Link>
  )
}

function AuthCluster({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  const { user, ready, logout } = useAuth()

  if (!ready) return null

  if (!user) {
    return (
      <Link
        to="/login"
        className={
          compact
            ? 'rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--sea-ink)] no-underline'
            : 'nav-link text-sm font-semibold'
        }
      >
        {t('auth.login')}
      </Link>
    )
  }

  return (
    <button
      type="button"
      onClick={() => logout()}
      className={
        compact
          ? 'rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--sea-ink)]'
          : 'rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-3 py-1.5 text-sm font-semibold text-[var(--sea-ink)]'
      }
    >
      {t('auth.logout')}
    </button>
  )
}

export default function Header() {
  const { t } = useTranslation()

  return (
    <>
      <header className="sticky top-0 z-50 hidden border-b border-[var(--line)] bg-[var(--header-bg)] px-4 backdrop-blur-lg sm:block">
        <nav className="page-wrap grid grid-cols-[auto_1fr_auto] items-center gap-x-4 py-2 sm:py-2.5">
          <BrandLink className="inline-flex h-12 w-40 items-center overflow-hidden no-underline sm:w-48" />

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-semibold">
            <SiteLinks />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <p className="island-kicker m-0 hidden lg:block">{t('header.city')}</p>
            <LanguageToggle />
            <ThemeToggle />
            <AuthCluster />
          </div>
        </nav>
      </header>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:hidden">
        <nav className="nav-island island-shell pointer-events-auto mx-auto flex max-w-md flex-col gap-2 rounded-[1.5rem] px-3 py-2.5 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              className="inline-flex h-8 w-[7.75rem] shrink-0 items-center justify-center overflow-hidden no-underline"
              aria-label={t('nav.homeAria')}
            >
              <BrandLogo className="h-8 w-full origin-center scale-[3.35] object-contain" />
            </Link>
            <div className="flex items-center gap-1.5">
              <LanguageToggle />
              <ThemeToggle compact />
              <AuthCluster compact />
            </div>
          </div>
          <div
            className="grid grid-cols-3 gap-1 text-sm font-semibold"
          >
            <SiteLinks island />
          </div>
        </nav>
      </div>
    </>
  )
}

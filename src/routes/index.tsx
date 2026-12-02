import { createFileRoute, Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { getMovies } from '#/assets/movies.ts'
import ConcessionCard from '#/components/ConcessionCard.tsx'
import MovieCard from '#/components/MovieCard.tsx'
import { usePageTitle } from '#/i18n/usePageTitle.ts'
import {
  GIFT_CARD_AMOUNTS,
  cinema,
  formatDateLabel,
  formatRsd,
  formatRuntime,
  getConcessions,
  getFeaturedMovie,
  getMovieScreenings,
  getUpcomingDates,
} from '#/lib/cinema.ts'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('meta.homeTitle'))
  const movies = getMovies(i18n.language)
  const concessions = getConcessions(i18n.language)
  const featured = getFeaturedMovie(i18n.language)
  const upcoming = getUpcomingDates(featured.id, 5)
  const todayScreenings = getMovieScreenings(featured.id).filter(
    (screening) => screening.date === upcoming[0],
  )
  const runtime = formatRuntime(featured.runtime, i18n.language)

  return (
    <main className="pb-8">
      <section className="relative min-h-[72vh] overflow-hidden">
        {featured.backdrop ? (
          <img
            src={featured.backdrop}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div className="hero-scrim absolute inset-0" />
        <div className="sprocket-edge pointer-events-none absolute inset-y-0 left-0 hidden w-5 opacity-80 sm:block" />
        <div className="page-wrap relative flex min-h-[72vh] items-end px-4 pb-12 pt-24">
          <div className="rise-in max-w-2xl text-[#fbf6ec] [text-shadow:0_2px_24px_rgba(28,12,10,0.45)]">
            <p className="mb-3 text-[0.69rem] font-bold tracking-[0.18em] text-[#f0c7c2] uppercase">
              {t('home.nowOnScreen', { name: cinema.name })}
            </p>
            <h1 className="display-title mb-4 text-5xl leading-[0.95] font-bold tracking-tight text-[#fff8ef] sm:text-7xl">
              {featured.title}
            </h1>
            {featured.tagline ? (
              <p className="mb-5 text-lg text-[#f3e6d4] italic">
                {featured.tagline}
              </p>
            ) : null}
            <p className="mb-6 max-w-xl text-sm leading-6 text-[#e8d9c8] sm:text-base">
              {featured.genres.join(' · ')}
              {runtime ? ` · ${runtime}` : ''}
              {featured.certification ? ` · ${featured.certification}` : ''}
            </p>
            <div className="mb-8 flex flex-wrap gap-2">
              {upcoming.map((date) => (
                <span
                  key={date}
                  className="rounded-full border border-[rgba(251,246,236,0.22)] bg-[rgba(28,12,10,0.35)] px-3 py-1.5 text-xs font-semibold tracking-wide"
                >
                  {formatDateLabel(date, 'short', i18n.language)}
                  {todayScreenings.length > 0 && date === upcoming[0]
                    ? ` · ${todayScreenings.map((item) => item.time).join(', ')}`
                    : ''}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/movies/$slug"
                params={{ slug: featured.slug }}
                className="btn-maroon"
              >
                {t('home.filmDetails')}
              </Link>
              <a href="#now-showing" className="btn-ghost">
                {t('home.fullRepertoire')}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="now-showing" className="page-wrap px-4 pt-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="island-kicker mb-2">{t('home.repertoire')}</p>
            <h2 className="display-title m-0 text-3xl text-[var(--sea-ink)] sm:text-4xl">
              {t('home.playingThisWeek')}
            </h2>
          </div>
          <p className="m-0 max-w-sm text-sm text-[var(--sea-ink-soft)]">
            {t('home.weekIntro', {
              date: formatDateLabel(
                upcoming[0] ?? '2026-11-23',
                'short',
                i18n.language,
              ),
            })}
          </p>
        </div>
        <div className="poster-scroll">
          {movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>

      <section className="page-wrap px-4 pt-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="island-kicker mb-2">{t('home.bar')}</p>
            <h2 className="display-title m-0 text-3xl text-[var(--sea-ink)] sm:text-4xl">
              {t('home.intervalTitle')}
            </h2>
          </div>
          <Link to="/snacks" className="btn-cream">
            {t('home.allSnacks')}
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {concessions.map((item) => (
            <ConcessionCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      <section className="page-wrap px-4 pt-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="island-kicker mb-2">{t('home.giftsKicker')}</p>
            <h2 className="display-title m-0 text-3xl text-[var(--sea-ink)] sm:text-4xl">
              {t('home.giftsTitle')}
            </h2>
          </div>
          <Link to="/gift-cards" className="btn-cream">
            {t('home.allGifts')}
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {GIFT_CARD_AMOUNTS.map((amount) => (
            <Link
              key={amount}
              to="/gift-cards"
              search={{ amount }}
              className="gift-voucher no-underline"
            >
              <div className="gift-voucher-face">
                <p className="m-0 text-[0.69rem] font-bold tracking-[0.18em] uppercase">
                  Tiketas
                </p>
                <p className="display-title mt-3 mb-1 text-4xl leading-none text-[#fff8ef]">
                  {formatRsd(amount, i18n.language)}
                </p>
                <p className="m-0 text-sm text-[#f0c7c2]">{t('gifts.forFilm')}</p>
              </div>
              <div className="gift-voucher-stub">
                <span className="text-sm font-bold text-[var(--maroon)]">
                  {t('gifts.select')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}

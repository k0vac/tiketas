import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { Screening } from '#/lib/cinema.ts'
import {
  formatDateLabel,
  formatRsd,
  occupancyKey,
  ticketTypes,
} from '#/lib/cinema.ts'

export default function ScreeningTable({
  screenings,
}: {
  screenings: Array<Screening>
}) {
  const { t, i18n } = useTranslation()

  if (screenings.length === 0) {
    return (
      <p className="m-0 text-[var(--sea-ink-soft)]">{t('screening.none')}</p>
    )
  }

  return (
    <div className="grid gap-3">
      {screenings.map((screening) => (
        <article
          key={screening.id}
          className="ticket-card rounded-[1.35rem] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="display-title m-0 text-xl text-[var(--sea-ink)]">
                {formatDateLabel(screening.date, 'short', i18n.language)} ·{' '}
                {screening.time}
              </p>
              <p className="mt-1 mb-0 text-sm text-[var(--sea-ink-soft)]">
                {screening.hall} · {screening.language} / {screening.subtitles}{' '}
                {t('screening.subtitles')}
              </p>
              <p className="mt-2 mb-0 text-xs font-bold tracking-[0.12em] text-[var(--maroon)] uppercase">
                {t(occupancyKey(screening))} ·{' '}
                {t('screening.seats', {
                  available: screening.availableSeats,
                  capacity: screening.capacity,
                })}
              </p>
            </div>
            <Link
              to="/checkout/$screeningId"
              params={{ screeningId: screening.id }}
              search={{ step: 'seats' }}
              className="btn-maroon px-4 py-2 text-xs"
            >
              {t('screening.buy')}
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {ticketTypes.map((type) => (
              <span
                key={type.id}
                className="rounded-full border border-[var(--line)] bg-[var(--chip-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--sea-ink)]"
              >
                {t(`tickets.${type.id}`)} {formatRsd(screening.prices[type.id], i18n.language)}
              </span>
            ))}
          </div>
        </article>
      ))}
    </div>
  )
}

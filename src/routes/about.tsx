import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '#/i18n/usePageTitle.ts'
import { cinema } from '#/lib/cinema.ts'

export const Route = createFileRoute('/about')({
  component: About,
  head: () => ({
    meta: [{ title: 'O nama · Tiketas' }],
  }),
})

function About() {
  const { t } = useTranslation()
  usePageTitle(t('meta.about'))

  return (
    <main className="page-wrap px-4 py-12">
      <section className="island-shell overflow-hidden rounded-[2rem]">
        <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="p-6 sm:p-10">
            <p className="island-kicker mb-3">{t('about.kicker')}</p>
            <h1 className="display-title mb-4 text-4xl text-[var(--sea-ink)] sm:text-5xl">
              {t('about.title')}
            </h1>
            <p className="mb-4 max-w-2xl text-base leading-7 text-[var(--sea-ink-soft)]">
              {t('about.p1', { city: cinema.city })}
            </p>
            <p className="m-0 max-w-2xl text-base leading-7 text-[var(--sea-ink-soft)]">
              {t('about.p2', {
                address: cinema.address,
                district: cinema.district,
              })}
            </p>
          </div>
          <div className="border-t border-[var(--line)] bg-[color-mix(in_oklab,var(--cream-deep)_55%,transparent)] p-6 sm:p-10 lg:border-t-0 lg:border-l">
            <p className="island-kicker mb-4">{t('about.notes')}</p>
            <dl className="m-0 grid gap-4 text-sm">
              <div>
                <dt className="font-semibold text-[var(--maroon)]">
                  {t('about.address')}
                </dt>
                <dd className="mt-1 text-[var(--sea-ink)]">
                  {cinema.address}, {cinema.district}, {cinema.city}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--maroon)]">
                  {t('about.boxOffice')}
                </dt>
                <dd className="mt-1 text-[var(--sea-ink)]">{cinema.phone}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--maroon)]">
                  {t('about.programme')}
                </dt>
                <dd className="mt-1 text-[var(--sea-ink)]">
                  {t('about.programmeValue')}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </main>
  )
}

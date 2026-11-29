import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import ConcessionCard from '#/components/ConcessionCard.tsx'
import { usePageTitle } from '#/i18n/usePageTitle.ts'
import { getConcessions } from '#/lib/cinema.ts'

export const Route = createFileRoute('/snacks')({
  component: Snacks,
  head: () => ({
    meta: [{ title: 'Grickalice · Tiketas' }],
  }),
})

function Snacks() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('meta.snacks'))
  const concessions = getConcessions(i18n.language)

  return (
    <main className="page-wrap px-4 py-12">
      <p className="island-kicker mb-2">{t('snacks.bar')}</p>
      <h1 className="display-title mb-3 text-4xl text-[var(--sea-ink)] sm:text-5xl">
        {t('snacks.title')}
      </h1>
      <p className="mb-10 max-w-2xl text-base leading-7 text-[var(--sea-ink-soft)]">
        {t('snacks.intro')}
      </p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {concessions.map((item) => (
          <ConcessionCard key={item.id} item={item} />
        ))}
      </div>
    </main>
  )
}

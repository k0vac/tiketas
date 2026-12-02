import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import HallMap from '#/components/HallMap.tsx'
import { usePageTitle } from '#/i18n/usePageTitle.ts'
import { getHalls } from '#/lib/cinema.ts'

export const Route = createFileRoute('/halls')({
  component: Halls,
  head: () => ({
    meta: [{ title: 'Sale · Tiketas' }],
  }),
})

function Halls() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('meta.halls'))
  const halls = getHalls(i18n.language)
  const [selectedId, setSelectedId] = useState(halls[0]?.id ?? 1)
  const selected = halls.find((hall) => hall.id === selectedId) ?? halls[0]

  return (
    <main className="page-wrap px-4 py-12">
      <p className="island-kicker mb-2">{t('halls.kicker')}</p>
      <h1 className="display-title mb-3 text-4xl text-[var(--sea-ink)] sm:text-5xl">
        {t('halls.title')}
      </h1>
      <p className="mb-10 max-w-2xl text-base leading-7 text-[var(--sea-ink-soft)]">
        {t('halls.intro')}
      </p>

      <section className="island-shell overflow-hidden rounded-[2rem] p-5 sm:p-8">
        <HallMap
          halls={halls}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </section>

      {selected ? (
        <section
          className="island-shell mt-6 overflow-hidden rounded-[2rem]"
          aria-live="polite"
        >
          <div className="grid gap-0 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="hall-preview-photo aspect-[16/9] bg-[var(--cream-deep)] lg:aspect-auto lg:min-h-[22rem]">
              <img
                key={selected.id}
                src={selected.image}
                alt={selected.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="border-t border-[var(--line)] p-6 sm:p-8 lg:border-t-0 lg:border-l">
              <p className="island-kicker mb-2">{selected.subtitle}</p>
              <h2 className="display-title mb-4 text-3xl text-[var(--sea-ink)] sm:text-4xl">
                {selected.title}
              </h2>
              <p className="m-0 text-base leading-7 text-[var(--sea-ink-soft)]">
                {selected.description}
              </p>
              <p className="mt-6 mb-0 text-sm font-semibold text-[var(--maroon)]">
                {t('halls.capacity', { count: selected.capacity })}
              </p>
            </div>
          </div>
        </section>
      ) : null}
    </main>
  )
}

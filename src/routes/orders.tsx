import { useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '#/i18n/usePageTitle.ts'
import { ApiError, fetchOrders } from '#/lib/api.ts'
import { useAuth } from '#/lib/auth.tsx'
import {
  concessionLines,
  formatSeatList,
} from '#/lib/checkout.ts'
import type { CheckoutOrder } from '#/lib/checkout.ts'
import { formatRsd } from '#/lib/cinema.ts'

export const Route = createFileRoute('/orders')({
  head: () => ({
    meta: [{ title: 'Porudžbine · Tiketas' }],
  }),
  component: OrdersPage,
})

function OrdersPage() {
  const { t, i18n } = useTranslation()
  const { user, ready } = useAuth()
  const [orders, setOrders] = useState<Array<CheckoutOrder> | null>(null)
  const [error, setError] = useState<string | null>(null)

  usePageTitle(t('meta.orders'))

  useEffect(() => {
    if (!ready || !user) return
    let cancelled = false
    void fetchOrders()
      .then((next) => {
        if (!cancelled) setOrders(next)
      })
      .catch((caught) => {
        if (cancelled) return
        setError(
          caught instanceof ApiError ? caught.message : t('orders.loadFailed'),
        )
        setOrders([])
      })
    return () => {
      cancelled = true
    }
  }, [ready, t, user])

  if (!ready) {
    return (
      <main className="page-wrap px-4 py-12">
        <p className="m-0 text-[var(--sea-ink-soft)]">{t('orders.loading')}</p>
      </main>
    )
  }

  if (!user) {
    return (
      <main className="page-wrap px-4 py-12">
        <section className="island-shell mx-auto max-w-2xl rounded-[1.8rem] p-6 sm:p-10">
          <p className="island-kicker mb-3">{t('orders.kicker')}</p>
          <h1 className="display-title mb-3 text-4xl text-[var(--sea-ink)]">
            {t('orders.signInTitle')}
          </h1>
          <p className="mb-8 max-w-xl text-base leading-7 text-[var(--sea-ink-soft)]">
            {t('orders.signInPrompt')}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/login"
              search={{ redirect: '/orders' }}
              className="btn-maroon"
            >
              {t('auth.login')}
            </Link>
            <Link
              to="/register"
              search={{ redirect: '/orders' }}
              className="btn-cream"
            >
              {t('auth.register')}
            </Link>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="page-wrap px-4 py-12">
      <p className="island-kicker mb-2">{t('orders.kicker')}</p>
      <h1 className="display-title mb-2 text-4xl text-[var(--sea-ink)] sm:text-5xl">
        {t('orders.title')}
      </h1>
      <p className="mb-8 max-w-2xl text-base leading-7 text-[var(--sea-ink-soft)]">
        {t('orders.intro', { name: user.name })}
      </p>

      {error ? (
        <p className="mb-6 text-sm font-semibold text-[var(--maroon)]">{error}</p>
      ) : null}

      {orders === null ? (
        <p className="m-0 text-[var(--sea-ink-soft)]">{t('orders.loading')}</p>
      ) : orders.length === 0 ? (
        <section className="island-shell rounded-[1.6rem] p-6 sm:p-8">
          <p className="m-0 text-base leading-7 text-[var(--sea-ink-soft)]">
            {t('orders.empty')}
          </p>
          <Link to="/" className="btn-maroon mt-6">
            {t('orders.emptyCta')}
          </Link>
        </section>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} language={i18n.language} />
          ))}
        </div>
      )}
    </main>
  )
}

function OrderCard({
  order,
  language,
}: {
  order: CheckoutOrder
  language: string
}) {
  const { t } = useTranslation()
  const snacks = concessionLines(order, language)
  const bookedOn = new Intl.DateTimeFormat(
    language.startsWith('en') ? 'en-GB' : 'sr-Latn-RS',
    { dateStyle: 'medium', timeStyle: 'short' },
  ).format(new Date(order.createdAt))

  return (
    <article className="ticket-card rounded-[1.5rem] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="island-kicker m-0">{order.id}</p>
          <h2 className="display-title mt-1 mb-1 text-2xl text-[var(--sea-ink)]">
            {order.movieTitle}
          </h2>
          <p className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
            {order.screeningLabel}
          </p>
        </div>
        <p className="m-0 text-lg font-extrabold text-[var(--maroon)]">
          {formatRsd(order.total, language)}
        </p>
      </div>
      <dl className="mt-4 grid gap-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--sea-ink-soft)]">{t('orders.bookedOn')}</dt>
          <dd className="m-0 text-[var(--sea-ink)]">{bookedOn}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--sea-ink-soft)]">{t('checkout.seats')}</dt>
          <dd className="m-0 text-[var(--sea-ink)]">
            {formatSeatList(order.seats)} · {t(`tickets.${order.ticketType}`)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--sea-ink-soft)]">{t('checkout.snacks')}</dt>
          <dd className="m-0 text-right text-[var(--sea-ink)]">
            {snacks.length === 0
              ? t('checkout.none')
              : snacks
                  .map((line) => `${line.qty} × ${line.item.title}`)
                  .join(', ')}
          </dd>
        </div>
      </dl>
    </article>
  )
}

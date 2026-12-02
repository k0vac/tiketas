import { useEffect, useMemo, useState } from 'react'
import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { Trans, useTranslation } from 'react-i18next'
import { getMovieById } from '#/assets/movies.ts'
import SeatMap from '#/components/SeatMap.tsx'
import { usePageTitle } from '#/i18n/usePageTitle.ts'
import {
  formatRsd,
  getConcessions,
  getScreeningById,
  ticketTypes,
} from '#/lib/cinema.ts'
import type { Screening } from '#/lib/cinema.ts'
import { ApiError, createOrder, fetchOccupiedSeats } from '#/lib/api.ts'
import { useAuth } from '#/lib/auth.tsx'
import {
  clearDraft,
  concessionLines,
  draftTotals,
  formatSeatList,
  getOccupiedSeats,
  loadDraft,
  loadLastOrder,
  parseCheckoutStep,
  saveDraft,
  saveOrder,
  screeningSummary,
  validateContact,
} from '#/lib/checkout.ts'
import type {
  CheckoutDraft,
  CheckoutOrder,
  CheckoutStep,
} from '#/lib/checkout.ts'

export const Route = createFileRoute('/checkout/$screeningId')({
  validateSearch: (
    search: Record<string, unknown>,
  ): { step: CheckoutStep } => ({
    step: parseCheckoutStep(search.step),
  }),
  loader: ({ params }) => {
    const screening = getScreeningById(params.screeningId)
    if (!screening) throw notFound()
    const movie = getMovieById(screening.movieId)
    if (!movie) throw notFound()
    return { screening, movie }
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `Rezervacija · ${loaderData.movie.title} · Tiketas`
          : 'Rezervacija · Tiketas',
      },
    ],
  }),
  component: CheckoutPage,
})

function CheckoutPage() {
  const { t, i18n } = useTranslation()
  const { screening, movie: loadedMovie } = Route.useLoaderData()
  const movie = getMovieById(loadedMovie.id, i18n.language) ?? loadedMovie
  const concessions = getConcessions(i18n.language)
  const { step } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { user, ready } = useAuth()
  const [draft, setDraft] = useState<CheckoutDraft | null>(null)
  const [order, setOrder] = useState<CheckoutOrder | null>(null)
  const [errors, setErrors] = useState<Partial<CheckoutDraft['contact']>>({})
  const [bookedSeats, setBookedSeats] = useState<Array<string>>([])
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const occupied = useMemo(() => {
    const next = getOccupiedSeats(screening)
    for (const seat of bookedSeats) next.add(seat)
    return next
  }, [bookedSeats, screening])
  const checkoutRedirect = `/checkout/${screening.id}?step=details`

  usePageTitle(t('meta.book', { title: movie.title }))

  useEffect(() => {
    let cancelled = false
    void fetchOccupiedSeats(screening.id)
      .then((seats) => {
        if (!cancelled) setBookedSeats(seats)
      })
      .catch(() => {
        if (!cancelled) setBookedSeats([])
      })
    return () => {
      cancelled = true
    }
  }, [screening.id])

  useEffect(() => {
    const loaded = loadDraft(screening.id)
    const taken = getOccupiedSeats(screening)
    setDraft({
      ...loaded,
      seats: loaded.seats.filter((seat) => !taken.has(seat)),
    })
  }, [screening.id])

  useEffect(() => {
    setDraft((current) => {
      if (!current) return current
      const nextSeats = current.seats.filter((seat) => !occupied.has(seat))
      if (nextSeats.length === current.seats.length) return current
      return { ...current, seats: nextSeats }
    })
  }, [occupied])

  useEffect(() => {
    if (!user) return
    setDraft((current) => {
      if (!current) return current
      const empty =
        current.contact.name === '' &&
        current.contact.email === '' &&
        current.contact.phone === ''
      if (!empty) return current
      return {
        ...current,
        contact: {
          name: user.name,
          email: user.email,
          phone: user.phone,
        },
      }
    })
  }, [user])

  useEffect(() => {
    if (step !== 'done') return
    setOrder((current) => current ?? loadLastOrder())
  }, [step])

  useEffect(() => {
    if (!draft || order) return
    saveDraft(draft)
  }, [draft, order])

  useEffect(() => {
    if (!draft || order) return
    if (step === 'done') {
      void navigate({ search: { step: 'seats' }, replace: true })
      return
    }
    if ((step === 'snacks' || step === 'details') && draft.seats.length === 0) {
      void navigate({ search: { step: 'seats' }, replace: true })
    }
  }, [draft, navigate, order, step])

  function goTo(next: CheckoutStep) {
    void navigate({ search: { step: next } })
  }

  function update(patch: Partial<CheckoutDraft>) {
    setDraft((current) => (current ? { ...current, ...patch } : current))
  }

  function toggleSeat(id: string) {
    if (occupied.has(id)) return
    setDraft((current) => {
      if (!current) return current
      const selected = current.seats.includes(id)
        ? current.seats.filter((seat) => seat !== id)
        : [...current.seats, id]
      return { ...current, seats: selected }
    })
  }

  function setSnackQty(id: number, qty: number) {
    const nextQty = Math.min(9, Math.max(0, qty))
    setDraft((current) => {
      if (!current) return current
      const next = { ...current.concessions }
      if (nextQty === 0) delete next[String(id)]
      else next[String(id)] = nextQty
      return { ...current, concessions: next }
    })
  }

  async function confirmBooking() {
    if (!draft) return
    if (!user) {
      void navigate({
        to: '/login',
        search: { redirect: checkoutRedirect },
      })
      return
    }
    const nextErrors = validateContact(draft.contact)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    if (draft.seats.length === 0) {
      goTo('seats')
      return
    }

    setSubmitting(true)
    setSubmitError(null)
    try {
      const confirmed = await createOrder({
        screeningId: screening.id,
        ticketType: draft.ticketType,
        seats: draft.seats,
        concessions: draft.concessions,
        contact: {
          name: draft.contact.name.trim(),
          email: draft.contact.email.trim(),
          phone: draft.contact.phone.trim(),
        },
        movieTitle: movie.title,
        screeningLabel: screeningSummary(screening, i18n.language),
      })
      saveOrder(confirmed)
      clearDraft()
      setOrder(confirmed)
      goTo('done')
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setBookedSeats((current) => [...current, ...caught.seats])
        setSubmitError(t('checkout.seatsTaken'))
        goTo('seats')
        return
      }
      if (caught instanceof ApiError && caught.status === 401) {
        void navigate({
          to: '/login',
          search: { redirect: checkoutRedirect },
        })
        return
      }
      setSubmitError(
        caught instanceof ApiError ? caught.message : t('checkout.bookingFailed'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!draft) {
    return (
      <main className="page-wrap px-4 py-12">
        <p className="m-0 text-[var(--sea-ink-soft)]">
          {t('checkout.loading')}
        </p>
      </main>
    )
  }

  if (step === 'done') {
    if (!order) {
      return (
        <main className="page-wrap px-4 py-12">
          <p className="m-0 text-[var(--sea-ink-soft)]">
            {t('checkout.loading')}
          </p>
        </main>
      )
    }
    return (
      <Confirmation
        movieSlug={movie.slug}
        order={order}
        screening={screening}
      />
    )
  }

  const totals = draftTotals(draft, screening)
  const copy =
    step === 'seats'
      ? { kicker: t('checkout.seatsKicker'), title: t('checkout.seatsTitle') }
      : step === 'snacks'
        ? {
            kicker: t('checkout.snacksKicker'),
            title: t('checkout.snacksTitle'),
          }
        : {
            kicker: t('checkout.detailsKicker'),
            title: t('checkout.detailsTitle'),
          }

  return (
    <main className="page-wrap px-4 py-10 sm:py-12">
      <Link
        to="/movies/$slug"
        params={{ slug: movie.slug }}
        className="mb-5 inline-block text-xs font-bold tracking-[0.16em] text-[var(--maroon)] uppercase no-underline"
      >
        ← {movie.title}
      </Link>
      <p className="island-kicker mb-2">{copy.kicker}</p>
      <h1 className="display-title mb-2 text-4xl text-[var(--sea-ink)] sm:text-5xl">
        {copy.title}
      </h1>
      <p className="mb-8 max-w-2xl text-base leading-7 text-[var(--sea-ink-soft)]">
        {movie.title} · {screeningSummary(screening, i18n.language)}
      </p>

      <ol className="checkout-steps mb-8">
        <li aria-current={step === 'seats' ? 'step' : undefined}>
          {t('checkout.stepSeat')}
        </li>
        <li aria-current={step === 'snacks' ? 'step' : undefined}>
          {t('checkout.stepSnacks')}
        </li>
        <li aria-current={step === 'details' ? 'step' : undefined}>
          {t('checkout.stepPay')}
        </li>
      </ol>

      {step === 'seats' ? (
        <section className="island-shell rounded-[1.6rem] p-5 sm:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="island-kicker mb-2">{t('checkout.ticketType')}</p>
              <div className="flex flex-wrap gap-2">
                {ticketTypes.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    className="chip-toggle"
                    data-active={draft.ticketType === type.id}
                    onClick={() => update({ ticketType: type.id })}
                  >
                    {t(`tickets.${type.id}`)} ·{' '}
                    {formatRsd(screening.prices[type.id], i18n.language)}
                  </button>
                ))}
              </div>
            </div>
            <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
              {draft.seats.length === 0
                ? t('checkout.selectSeat')
                : t('checkout.seatsPicked', {
                    count: draft.seats.length,
                    price: formatRsd(totals.ticketTotal, i18n.language),
                  })}
            </p>
          </div>
          <SeatMap
            occupied={occupied}
            selected={draft.seats}
            onToggle={toggleSeat}
          />
          <div className="mt-8 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              className="btn-maroon"
              disabled={draft.seats.length === 0}
              onClick={() => goTo('snacks')}
            >
              {t('checkout.continueSnacks')}
            </button>
          </div>
        </section>
      ) : null}

      {step === 'snacks' ? (
        <section>
          <p className="mb-6 max-w-2xl text-sm leading-6 text-[var(--sea-ink-soft)]">
            {t('checkout.snacksIntro')}
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            {concessions.map((item) => {
              const qty = draft.concessions[String(item.id)] ?? 0
              return (
                <article
                  key={item.id}
                  className="ticket-card overflow-hidden rounded-[1.4rem]"
                >
                  <div className="aspect-square bg-[var(--cream-deep)]">
                    <img
                      src={item.image}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="px-5 py-4">
                    <p className="island-kicker m-0">
                      {item.subtitle ?? t('snacks.fallbackSubtitle')}
                    </p>
                    <h2 className="display-title mt-1 mb-1 text-2xl text-[var(--sea-ink)]">
                      {item.title}
                    </h2>
                    <p className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
                      {item.description}
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <p className="m-0 text-lg font-extrabold text-[var(--maroon)]">
                        {formatRsd(item.price, i18n.language)}
                      </p>
                      <div className="qty-stepper">
                        <button
                          type="button"
                          aria-label={t('checkout.fewer', {
                            title: item.title,
                          })}
                          disabled={qty === 0}
                          onClick={() => setSnackQty(item.id, qty - 1)}
                        >
                          −
                        </button>
                        <span>{qty}</span>
                        <button
                          type="button"
                          aria-label={t('checkout.more', { title: item.title })}
                          disabled={qty >= 9}
                          onClick={() => setSnackQty(item.id, qty + 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <button
              type="button"
              className="btn-cream"
              onClick={() => goTo('seats')}
            >
              {t('checkout.backSeats')}
            </button>
            <button
              type="button"
              className="btn-maroon"
              onClick={() => goTo('details')}
            >
              {t('checkout.continueCheckout')}
            </button>
          </div>
        </section>
      ) : null}

      {step === 'details' ? (
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(16rem,0.95fr)]">
          <form
            className="island-shell rounded-[1.6rem] p-5 sm:p-8"
            onSubmit={(event) => {
              event.preventDefault()
              void confirmBooking()
            }}
          >
            <p className="island-kicker mb-4">{t('checkout.contact')}</p>
            <div className="grid gap-4">
              <Field
                id="checkout-name"
                label={t('checkout.name')}
                error={errors.name ? t(errors.name) : undefined}
                value={draft.contact.name}
                autoComplete="name"
                onChange={(value) =>
                  update({ contact: { ...draft.contact, name: value } })
                }
              />
              <Field
                id="checkout-email"
                label={t('checkout.email')}
                type="email"
                error={errors.email ? t(errors.email) : undefined}
                value={draft.contact.email}
                autoComplete="email"
                onChange={(value) =>
                  update({ contact: { ...draft.contact, email: value } })
                }
              />
              <Field
                id="checkout-phone"
                label={t('checkout.phone')}
                type="tel"
                error={errors.phone ? t(errors.phone) : undefined}
                value={draft.contact.phone}
                autoComplete="tel"
                onChange={(value) =>
                  update({ contact: { ...draft.contact, phone: value } })
                }
              />
            </div>
            {ready && !user ? (
              <div className="mt-5 rounded-[1.1rem] border border-[var(--line)] bg-[var(--chip-bg)] p-4">
                <p className="mt-0 mb-3 text-sm leading-6 text-[var(--sea-ink)]">
                  {t('checkout.needAccount')}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/login"
                    search={{ redirect: checkoutRedirect }}
                    className="btn-maroon px-4 py-2 text-xs"
                  >
                    {t('auth.login')}
                  </Link>
                  <Link
                    to="/register"
                    search={{ redirect: checkoutRedirect }}
                    className="btn-cream px-4 py-2 text-xs"
                  >
                    {t('auth.register')}
                  </Link>
                </div>
              </div>
            ) : (
              <p className="mt-5 mb-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
                {t('checkout.mockNote')}
              </p>
            )}
            {submitError ? (
              <p className="mt-4 mb-0 text-sm font-semibold text-[var(--maroon)]">
                {submitError}
              </p>
            ) : null}
            <div className="mt-8 flex flex-wrap justify-between gap-3">
              <button
                type="button"
                className="btn-cream"
                onClick={() => goTo('snacks')}
              >
                {t('checkout.backSnacks')}
              </button>
              <button
                type="submit"
                className="btn-maroon"
                disabled={submitting || !user}
              >
                {submitting ? t('checkout.submitting') : t('checkout.confirm')}
              </button>
            </div>
          </form>
          <OrderSummary draft={draft} screening={screening} totals={totals} />
        </section>
      ) : null}
    </main>
  )
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  type = 'text',
  autoComplete,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  type?: string
  autoComplete?: string
}) {
  return (
    <label className="grid gap-1.5" htmlFor={id}>
      <span className="text-sm font-semibold text-[var(--maroon)]">
        {label}
      </span>
      <input
        id={id}
        className="checkout-field"
        type={type}
        value={value}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? (
        <span className="text-xs font-semibold text-[var(--maroon)]">
          {error}
        </span>
      ) : null}
    </label>
  )
}

function OrderSummary({
  draft,
  screening,
  totals,
}: {
  draft: CheckoutDraft
  screening: Screening
  totals: ReturnType<typeof draftTotals>
}) {
  const { t, i18n } = useTranslation()
  const snacks = concessionLines(draft, i18n.language)
  const typeLabel = t(`tickets.${draft.ticketType}`)
  return (
    <aside className="ticket-card h-fit rounded-[1.6rem] p-5 sm:p-6">
      <p className="island-kicker mb-3">{t('checkout.yourOrder')}</p>
      <h2 className="display-title mt-0 mb-1 text-2xl text-[var(--sea-ink)]">
        {t('checkout.timesType', {
          count: draft.seats.length,
          type: typeLabel,
        })}
      </h2>
      <p className="mt-0 mb-4 text-sm leading-6 text-[var(--sea-ink-soft)]">
        {screeningSummary(screening, i18n.language)}
        <br />
        {t('checkout.seatsList', { seats: formatSeatList(draft.seats) })}
      </p>
      <dl className="m-0 grid gap-2 text-sm">
        <SummaryRow
          label={t('checkout.ticketLine', { type: typeLabel })}
          value={formatRsd(totals.ticketTotal, i18n.language)}
        />
        {snacks.length === 0 ? (
          <SummaryRow label={t('checkout.snacks')} value={t('checkout.none')} />
        ) : (
          snacks.map((line) => (
            <SummaryRow
              key={line.item.id}
              label={`${line.qty} × ${line.item.title}`}
              value={formatRsd(line.lineTotal, i18n.language)}
            />
          ))
        )}
        <SummaryRow
          label={t('checkout.total')}
          value={formatRsd(totals.total, i18n.language)}
          strong
        />
      </dl>
    </aside>
  )
}

function SummaryRow({
  label,
  value,
  strong = false,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div
      className={`flex items-start justify-between gap-3 ${strong ? 'mt-2 border-t border-dashed border-[var(--line)] pt-3' : ''}`}
    >
      <dt
        className={
          strong
            ? 'font-bold text-[var(--sea-ink)]'
            : 'text-[var(--sea-ink-soft)]'
        }
      >
        {label}
      </dt>
      <dd
        className={`m-0 ${strong ? 'font-extrabold text-[var(--maroon)]' : 'text-[var(--sea-ink)]'}`}
      >
        {value}
      </dd>
    </div>
  )
}

function Confirmation({
  movieSlug,
  order,
  screening,
}: {
  movieSlug: string
  order: CheckoutOrder
  screening: Screening
}) {
  const { t, i18n } = useTranslation()
  const snacks = concessionLines(order, i18n.language)
  const typeLabel = t(`tickets.${order.ticketType}`)
  return (
    <main className="page-wrap px-4 py-10 sm:py-12">
      <section className="island-shell rise-in rounded-[1.8rem] p-6 sm:p-10">
        <p className="island-kicker mb-3">{t('checkout.booked')}</p>
        <h1 className="display-title mb-3 text-4xl text-[var(--sea-ink)] sm:text-5xl">
          {t('checkout.ready')}
        </h1>
        <p className="mb-8 max-w-2xl text-base leading-7 text-[var(--sea-ink-soft)]">
          <Trans
            i18nKey="checkout.reference"
            values={{ id: order.id, title: order.movieTitle }}
            components={{
              strong: <strong className="text-[var(--maroon)]" />,
            }}
          />
        </p>
        <div className="grid gap-6 md:grid-cols-2">
          <dl className="m-0 grid gap-3 text-sm">
            <div>
              <dt className="font-semibold text-[var(--maroon)]">
                {t('checkout.screening')}
              </dt>
              <dd className="mt-0.5 text-[var(--sea-ink)]">
                {order.movieTitle}
                <br />
                {screeningSummary(screening, i18n.language)}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--maroon)]">
                {t('checkout.seats')}
              </dt>
              <dd className="mt-0.5 text-[var(--sea-ink)]">
                {formatSeatList(order.seats)} · {typeLabel}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--maroon)]">
                {t('checkout.guest')}
              </dt>
              <dd className="mt-0.5 text-[var(--sea-ink)]">
                {order.contact.name}
                <br />
                {order.contact.email}
                <br />
                {order.contact.phone}
              </dd>
            </div>
          </dl>
          <dl className="m-0 grid gap-2 text-sm">
            <SummaryRow
              label={t('checkout.ticketLine', { type: typeLabel })}
              value={formatRsd(order.ticketTotal, i18n.language)}
            />
            {snacks.length === 0 ? (
              <SummaryRow
                label={t('checkout.snacks')}
                value={t('checkout.none')}
              />
            ) : (
              snacks.map((line) => (
                <SummaryRow
                  key={line.item.id}
                  label={`${line.qty} × ${line.item.title}`}
                  value={formatRsd(line.lineTotal, i18n.language)}
                />
              ))
            )}
            <SummaryRow
              label={t('checkout.total')}
              value={formatRsd(order.total, i18n.language)}
              strong
            />
          </dl>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/orders" className="btn-maroon">
            {t('checkout.viewOrders')}
          </Link>
          <Link to="/" className="btn-cream">
            {t('notFound.back')}
          </Link>
          <Link
            to="/movies/$slug"
            params={{ slug: movieSlug }}
            className="btn-cream"
          >
            {t('home.filmDetails')}
          </Link>
        </div>
      </section>
    </main>
  )
}

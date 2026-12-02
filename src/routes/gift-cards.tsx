import { useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Trans, useTranslation } from 'react-i18next'
import { usePageTitle } from '#/i18n/usePageTitle.ts'
import {
  ApiError,
  createGiftCard,
  fetchGiftCards,
} from '#/lib/api.ts'
import type { GiftCard } from '#/lib/api.ts'
import { useAuth } from '#/lib/auth.tsx'
import { validateContact } from '#/lib/checkout.ts'
import type { CheckoutContact } from '#/lib/checkout.ts'
import {
  GIFT_CARD_AMOUNTS,
  formatRsd,
  isGiftCardAmount,
} from '#/lib/cinema.ts'
import type { GiftCardAmount } from '#/lib/cinema.ts'

const DEFAULT_AMOUNT: GiftCardAmount = 2000

export const Route = createFileRoute('/gift-cards')({
  validateSearch: (
    search: Record<string, unknown>,
  ): { amount?: GiftCardAmount } => {
    const raw = search.amount
    const parsed =
      typeof raw === 'number'
        ? raw
        : typeof raw === 'string'
          ? Number(raw)
          : NaN
    return isGiftCardAmount(parsed) ? { amount: parsed } : {}
  },
  head: () => ({
    meta: [{ title: 'Poklon kartice · Tiketas' }],
  }),
  component: GiftCardsPage,
})

function GiftCardsPage() {
  const { t, i18n } = useTranslation()
  const { amount: amountFromSearch } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { user, ready } = useAuth()
  const [amount, setAmount] = useState<GiftCardAmount>(
    amountFromSearch ?? DEFAULT_AMOUNT,
  )
  const [recipientName, setRecipientName] = useState('')
  const [contact, setContact] = useState<CheckoutContact>({
    name: '',
    email: '',
    phone: '',
  })
  const [errors, setErrors] = useState<Partial<CheckoutContact>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [purchased, setPurchased] = useState<GiftCard | null>(null)
  const [cards, setCards] = useState<Array<GiftCard> | null>(null)
  const [listError, setListError] = useState<string | null>(null)

  usePageTitle(t('meta.gifts'))

  useEffect(() => {
    if (amountFromSearch) setAmount(amountFromSearch)
  }, [amountFromSearch])

  useEffect(() => {
    if (!user) return
    setContact((current) => {
      const empty =
        current.name === '' && current.email === '' && current.phone === ''
      if (!empty) return current
      return {
        name: user.name,
        email: user.email,
        phone: user.phone,
      }
    })
  }, [user])

  useEffect(() => {
    if (!ready || !user) {
      setCards(null)
      return
    }
    let cancelled = false
    void fetchGiftCards()
      .then((next) => {
        if (!cancelled) setCards(next)
      })
      .catch((caught) => {
        if (cancelled) return
        setListError(
          caught instanceof ApiError ? caught.message : t('gifts.loadFailed'),
        )
        setCards([])
      })
    return () => {
      cancelled = true
    }
  }, [ready, t, user])

  function pickAmount(next: GiftCardAmount) {
    setAmount(next)
    void navigate({ search: { amount: next }, replace: true })
  }

  const giftRedirect = `/gift-cards?amount=${amount}`

  async function confirmPurchase() {
    if (!user) {
      void navigate({
        to: '/login',
        search: { redirect: giftRedirect },
      })
      return
    }
    const nextErrors = validateContact(contact)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    setSubmitError(null)
    try {
      const card = await createGiftCard({
        amount,
        recipientName: recipientName.trim(),
        contact: {
          name: contact.name.trim(),
          email: contact.email.trim(),
          phone: contact.phone.trim(),
        },
      })
      setPurchased(card)
      setCards((current) => [card, ...(current ?? []).filter((item) => item.id !== card.id)])
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        void navigate({
          to: '/login',
          search: { redirect: giftRedirect },
        })
        return
      }
      setSubmitError(
        caught instanceof ApiError ? caught.message : t('gifts.failed'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (purchased) {
    return (
      <GiftConfirmation
        card={purchased}
        language={i18n.language}
        onBuyAnother={() => setPurchased(null)}
      />
    )
  }

  return (
    <main className="page-wrap px-4 py-12">
      <p className="island-kicker mb-2">{t('gifts.kicker')}</p>
      <h1 className="display-title mb-3 text-4xl text-[var(--sea-ink)] sm:text-5xl">
        {t('gifts.title')}
      </h1>
      <p className="mb-10 max-w-2xl text-base leading-7 text-[var(--sea-ink-soft)]">
        {t('gifts.intro')}
      </p>

      <p className="island-kicker mb-4">{t('gifts.choose')}</p>
      <div className="mb-10 grid gap-4 sm:grid-cols-3">
        {GIFT_CARD_AMOUNTS.map((value) => (
          <button
            key={value}
            type="button"
            className="gift-voucher text-left"
            data-active={amount === value}
            onClick={() => pickAmount(value)}
          >
            <div className="gift-voucher-face">
              <p className="m-0 text-[0.69rem] font-bold tracking-[0.18em] uppercase">
                Tiketas
              </p>
              <p className="display-title mt-3 mb-1 text-4xl leading-none">
                {formatRsd(value, i18n.language)}
              </p>
              <p className="m-0 text-sm text-[#f0c7c2]">{t('gifts.forFilm')}</p>
            </div>
            <div className="gift-voucher-stub">
              <span className="text-sm font-bold text-[var(--maroon)]">
                {amount === value ? t('gifts.selected') : t('gifts.select')}
              </span>
            </div>
          </button>
        ))}
      </div>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(16rem,0.95fr)]">
        <form
          className="island-shell rounded-[1.6rem] p-5 sm:p-8"
          onSubmit={(event) => {
            event.preventDefault()
            void confirmPurchase()
          }}
        >
          <p className="island-kicker mb-4">{t('gifts.detailsKicker')}</p>
          <div className="grid gap-4">
            <Field
              id="gift-recipient"
              label={t('gifts.recipient')}
              value={recipientName}
              autoComplete="off"
              onChange={setRecipientName}
            />
            <p className="-mt-2 mb-1 text-xs leading-5 text-[var(--sea-ink-soft)]">
              {t('gifts.recipientHint')}
            </p>
            <Field
              id="gift-name"
              label={t('checkout.name')}
              error={errors.name ? t(errors.name) : undefined}
              value={contact.name}
              autoComplete="name"
              onChange={(value) => setContact({ ...contact, name: value })}
            />
            <Field
              id="gift-email"
              label={t('checkout.email')}
              type="email"
              error={errors.email ? t(errors.email) : undefined}
              value={contact.email}
              autoComplete="email"
              onChange={(value) => setContact({ ...contact, email: value })}
            />
            <Field
              id="gift-phone"
              label={t('checkout.phone')}
              type="tel"
              error={errors.phone ? t(errors.phone) : undefined}
              value={contact.phone}
              autoComplete="tel"
              onChange={(value) => setContact({ ...contact, phone: value })}
            />
          </div>
          {ready && !user ? (
            <div className="mt-5 rounded-[1.1rem] border border-[var(--line)] bg-[var(--chip-bg)] p-4">
              <p className="mt-0 mb-3 text-sm leading-6 text-[var(--sea-ink)]">
                {t('gifts.needAccount')}
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/login"
                  search={{ redirect: giftRedirect }}
                  className="btn-maroon px-4 py-2 text-xs"
                >
                  {t('auth.login')}
                </Link>
                <Link
                  to="/register"
                  search={{ redirect: giftRedirect }}
                  className="btn-cream px-4 py-2 text-xs"
                >
                  {t('auth.register')}
                </Link>
              </div>
            </div>
          ) : (
            <p className="mt-5 mb-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
              {t('gifts.mockNote')}
            </p>
          )}
          {submitError ? (
            <p className="mt-4 mb-0 text-sm font-semibold text-[var(--maroon)]">
              {submitError}
            </p>
          ) : null}
          <div className="mt-8 flex justify-end">
            <button
              type="submit"
              className="btn-maroon"
              disabled={submitting || !user}
            >
              {submitting ? t('gifts.buying') : t('gifts.buy')}
            </button>
          </div>
        </form>

        <aside className="ticket-card h-fit rounded-[1.6rem] p-5 sm:p-6">
          <p className="island-kicker mb-3">{t('checkout.yourOrder')}</p>
          <h2 className="display-title mt-0 mb-1 text-2xl text-[var(--sea-ink)]">
            {formatRsd(amount, i18n.language)}
          </h2>
          <p className="mt-0 mb-4 text-sm leading-6 text-[var(--sea-ink-soft)]">
            {recipientName.trim()
              ? `${t('gifts.for')} ${recipientName.trim()}`
              : t('gifts.forFilm')}
          </p>
          <div className="flex items-start justify-between gap-3 border-t border-dashed border-[var(--line)] pt-3 text-sm">
            <span className="font-bold text-[var(--sea-ink)]">
              {t('checkout.total')}
            </span>
            <span className="font-extrabold text-[var(--maroon)]">
              {formatRsd(amount, i18n.language)}
            </span>
          </div>
        </aside>
      </section>

      {user ? (
        <section className="mt-12">
          <p className="island-kicker mb-4">{t('gifts.yours')}</p>
          {listError ? (
            <p className="mb-4 text-sm font-semibold text-[var(--maroon)]">
              {listError}
            </p>
          ) : null}
          {cards === null ? (
            <p className="m-0 text-[var(--sea-ink-soft)]">{t('orders.loading')}</p>
          ) : cards.length === 0 ? (
            <p className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
              {t('gifts.empty')}
            </p>
          ) : (
            <div className="grid gap-4">
              {cards.map((card) => (
                <SavedGiftCard
                  key={card.id}
                  card={card}
                  language={i18n.language}
                />
              ))}
            </div>
          )}
        </section>
      ) : null}
    </main>
  )
}

function GiftConfirmation({
  card,
  language,
  onBuyAnother,
}: {
  card: GiftCard
  language: string
  onBuyAnother: () => void
}) {
  const { t } = useTranslation()
  return (
    <main className="page-wrap px-4 py-10 sm:py-12">
      <section className="island-shell rise-in rounded-[1.8rem] p-6 sm:p-10">
        <p className="island-kicker mb-3">{t('gifts.booked')}</p>
        <h1 className="display-title mb-3 text-4xl text-[var(--sea-ink)] sm:text-5xl">
          {t('gifts.ready')}
        </h1>
        <p className="mb-8 max-w-2xl text-base leading-7 text-[var(--sea-ink-soft)]">
          <Trans
            i18nKey="gifts.reference"
            values={{
              id: card.id,
              amount: formatRsd(card.amount, language),
              email: card.contact.email,
            }}
            components={{
              strong: <strong className="text-[var(--maroon)]" />,
            }}
          />
        </p>
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <dl className="m-0 grid gap-3 text-sm">
            <div>
              <dt className="font-semibold text-[var(--maroon)]">
                {t('gifts.amount')}
              </dt>
              <dd className="mt-0.5 text-[var(--sea-ink)]">
                {formatRsd(card.amount, language)}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--maroon)]">
                {t('gifts.code')}
              </dt>
              <dd className="mt-0.5 font-bold tracking-wide text-[var(--sea-ink)]">
                {card.id}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--maroon)]">
                {t('gifts.for')}
              </dt>
              <dd className="mt-0.5 text-[var(--sea-ink)]">
                {card.recipientName || t('gifts.yourself')}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--maroon)]">
                {t('gifts.guest')}
              </dt>
              <dd className="mt-0.5 text-[var(--sea-ink)]">
                {card.contact.name}
                <br />
                {card.contact.email}
              </dd>
            </div>
          </dl>
          <GiftQr card={card} />
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn-maroon" onClick={onBuyAnother}>
            {t('gifts.buyAnother')}
          </button>
          <Link to="/" className="btn-cream">
            {t('notFound.back')}
          </Link>
        </div>
      </section>
    </main>
  )
}

function SavedGiftCard({
  card,
  language,
}: {
  card: GiftCard
  language: string
}) {
  const { t } = useTranslation()
  const bookedOn = new Intl.DateTimeFormat(
    language.startsWith('en') ? 'en-GB' : 'sr-Latn-RS',
    { dateStyle: 'medium', timeStyle: 'short' },
  ).format(new Date(card.createdAt))

  return (
    <article className="ticket-card grid gap-4 rounded-[1.5rem] p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">
      <div>
        <p className="island-kicker m-0">{card.id}</p>
        <h2 className="display-title mt-1 mb-1 text-2xl text-[var(--sea-ink)]">
          {formatRsd(card.amount, language)}
        </h2>
        <p className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
          {t('gifts.for')} {card.recipientName || t('gifts.yourself')}
          <br />
          {t('orders.bookedOn')} {bookedOn}
        </p>
      </div>
      <GiftQr card={card} compact />
    </article>
  )
}

function GiftQr({ card, compact = false }: { card: GiftCard; compact?: boolean }) {
  const { t } = useTranslation()
  if (!card.qrDataUrl) {
    return (
      <p className="m-0 text-sm font-bold tracking-wide text-[var(--maroon)]">
        {card.id}
      </p>
    )
  }
  return (
    <figure className={`m-0 ${compact ? '' : 'text-center'}`}>
      <img
        src={card.qrDataUrl}
        alt={t('gifts.qrAlt', { id: card.id })}
        className={`rounded-2xl border border-[var(--line)] bg-[#fbf6ec] ${compact ? 'h-28 w-28' : 'h-52 w-52'}`}
      />
      {compact ? null : (
        <figcaption className="mt-3 text-xs leading-5 text-[var(--sea-ink-soft)]">
          {t('gifts.qrHint')}
        </figcaption>
      )}
    </figure>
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
      <span className="text-sm font-semibold text-[var(--maroon)]">{label}</span>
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
        <span className="text-xs font-semibold text-[var(--maroon)]">{error}</span>
      ) : null}
    </label>
  )
}

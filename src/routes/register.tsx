import { useEffect, useState } from 'react'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '#/i18n/usePageTitle.ts'
import { ApiError, safeRedirect } from '#/lib/api.ts'
import { useAuth } from '#/lib/auth.tsx'

export const Route = createFileRoute('/register')({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect:
      typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  head: () => ({
    meta: [{ title: 'Nalog · Tiketas' }],
  }),
  component: RegisterPage,
})

function RegisterPage() {
  const { t } = useTranslation()
  const { register, user, ready } = useAuth()
  const router = useRouter()
  const { redirect } = Route.useSearch()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  usePageTitle(t('meta.register'))

  const next = safeRedirect(redirect)

  useEffect(() => {
    if (ready && user) router.history.push(next)
  }, [next, ready, router, user])

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError(t('auth.passwordShort'))
      return
    }
    if (password !== confirm) {
      setError(t('auth.passwordMatch'))
      return
    }
    setSubmitting(true)
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      })
      router.history.push(next)
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : t('auth.failed'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="page-wrap px-4 py-12">
      <section className="island-shell mx-auto max-w-lg rounded-[1.8rem] p-6 sm:p-10">
        <p className="island-kicker mb-3">{t('auth.kicker')}</p>
        <h1 className="display-title mb-2 text-4xl text-[var(--sea-ink)] sm:text-5xl">
          {t('auth.registerTitle')}
        </h1>
        <p className="mb-8 text-base leading-7 text-[var(--sea-ink-soft)]">
          {t('auth.registerIntro')}
        </p>
        <form className="grid gap-4" onSubmit={(event) => void onSubmit(event)}>
          <label className="grid gap-1.5" htmlFor="register-name">
            <span className="text-sm font-semibold text-[var(--maroon)]">
              {t('auth.name')}
            </span>
            <input
              id="register-name"
              className="checkout-field"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-1.5" htmlFor="register-email">
            <span className="text-sm font-semibold text-[var(--maroon)]">
              {t('auth.email')}
            </span>
            <input
              id="register-email"
              className="checkout-field"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-1.5" htmlFor="register-phone">
            <span className="text-sm font-semibold text-[var(--maroon)]">
              {t('auth.phone')}
            </span>
            <input
              id="register-phone"
              className="checkout-field"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-1.5" htmlFor="register-password">
            <span className="text-sm font-semibold text-[var(--maroon)]">
              {t('auth.password')}
            </span>
            <input
              id="register-password"
              className="checkout-field"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-1.5" htmlFor="register-confirm">
            <span className="text-sm font-semibold text-[var(--maroon)]">
              {t('auth.confirmPassword')}
            </span>
            <input
              id="register-confirm"
              className="checkout-field"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              required
            />
          </label>
          {error ? (
            <p className="m-0 text-sm font-semibold text-[var(--maroon)]">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            className="btn-maroon mt-2"
            disabled={submitting}
          >
            {submitting ? t('auth.submitting') : t('auth.register')}
          </button>
        </form>
        <p className="mt-6 mb-0 text-sm text-[var(--sea-ink-soft)]">
          {t('auth.haveAccount')}{' '}
          <Link
            to="/login"
            search={{ redirect }}
            className="font-semibold text-[var(--maroon)]"
          >
            {t('auth.login')}
          </Link>
        </p>
      </section>
    </main>
  )
}

import { useEffect, useState } from 'react'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '#/i18n/usePageTitle.ts'
import { ApiError, safeRedirect } from '#/lib/api.ts'
import { useAuth } from '#/lib/auth.tsx'

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect:
      typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  head: () => ({
    meta: [{ title: 'Prijava · Tiketas' }],
  }),
  component: LoginPage,
})

function LoginPage() {
  const { t } = useTranslation()
  const { login, user, ready } = useAuth()
  const router = useRouter()
  const { redirect } = Route.useSearch()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  usePageTitle(t('meta.login'))

  const next = safeRedirect(redirect)

  useEffect(() => {
    if (ready && user) router.history.push(next)
  }, [next, ready, router, user])

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login({ email: email.trim(), password })
      router.history.push(next)
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : t('auth.failed'),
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
          {t('auth.loginTitle')}
        </h1>
        <p className="mb-8 text-base leading-7 text-[var(--sea-ink-soft)]">
          {t('auth.loginIntro')}
        </p>
        <form className="grid gap-4" onSubmit={(event) => void onSubmit(event)}>
          <label className="grid gap-1.5" htmlFor="login-email">
            <span className="text-sm font-semibold text-[var(--maroon)]">
              {t('auth.email')}
            </span>
            <input
              id="login-email"
              className="checkout-field"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-1.5" htmlFor="login-password">
            <span className="text-sm font-semibold text-[var(--maroon)]">
              {t('auth.password')}
            </span>
            <input
              id="login-password"
              className="checkout-field"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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
            {submitting ? t('auth.submitting') : t('auth.login')}
          </button>
        </form>
        <p className="mt-6 mb-0 text-sm text-[var(--sea-ink-soft)]">
          {t('auth.needAccount')}{' '}
          <Link
            to="/register"
            search={{ redirect }}
            className="font-semibold text-[var(--maroon)]"
          >
            {t('auth.register')}
          </Link>
        </p>
      </section>
    </main>
  )
}

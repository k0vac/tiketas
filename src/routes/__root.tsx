import { useEffect } from 'react'
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { useTranslation } from 'react-i18next'
import Footer from '../components/Footer'
import Header from '../components/Header'
import NotFound from '../components/NotFound'
import {
  htmlLang,
  readStoredLocale,
} from '../i18n/config.ts'
import { AuthProvider } from '../lib/auth.tsx'
import { withBase } from '../lib/paths'

import appCss from '../styles.css?url'

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=stored==='dark'?'dark':'light';var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(mode);root.setAttribute('data-theme',mode);root.style.colorScheme=mode;}catch(e){}})();`

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Tiketas — Bioskop Beograd',
      },
      {
        name: 'description',
        content:
          'Tiketas je lažni beogradski bioskop za ulaznice, kokice i večernja sedišta.',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
      {
        rel: 'icon',
        href: withBase('/assets/img/brand/logotiketas.png') ?? '',
      },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function I18nHydrate() {
  const { i18n, t } = useTranslation()

  useEffect(() => {
    const stored = readStoredLocale()
    if (stored !== i18n.language) {
      void i18n.changeLanguage(stored)
    }
  }, [i18n])

  useEffect(() => {
    document.documentElement.lang = htmlLang(i18n.language)
    const description = document.querySelector('meta[name="description"]')
    if (description) {
      description.setAttribute('content', t('meta.description'))
    }
  }, [i18n.language, t])

  return null
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="font-sans antialiased [overflow-wrap:anywhere] selection:bg-[rgba(142,47,44,0.22)]">
        <AuthProvider>
          <I18nHydrate />
          <Header />
          {children}
          <Footer />
        </AuthProvider>
        {import.meta.env.DEV ? (
          <TanStackDevtools
            config={{
              position: 'bottom-right',
            }}
            plugins={[
              {
                name: 'Tanstack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        ) : null}
        <Scripts />
      </body>
    </html>
  )
}

import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import '@fortawesome/fontawesome-free/css/all.min.css'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import './styles/globals.css'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { ClientToast } from './components/ToastWrapper'
import { JsonLd } from './components/JsonLd'
import { absoluteUrl, SITE_NAME, SITE_ORIGIN } from './lib/seo'
import '@zyther/ggl-translate/styles'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: 'Free Online Developer Tools', template: '%s | DevTools Hub' },
  description: 'Free browser-based tools to format, inspect, convert, and generate code and data.',
  keywords: ['free developer tools', 'online developer tools', 'JSON formatter', 'code formatter', 'data converter', 'UUID generator', 'browser utilities'],
  authors: [{ name: 'DevTools Hub Team' }],
  alternates: { canonical: absoluteUrl('/') },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Free Online Developer Tools | DevTools Hub',
    description: 'Free browser-based tools to format, inspect, convert, and generate code and data.',
    url: SITE_ORIGIN,
    siteName: SITE_NAME,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Online Developer Tools | DevTools Hub',
    description: 'Free browser-based tools to format, inspect, convert, and generate code and data.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/assets/icons/favicon.ico" type="image/x-icon" />
      </head>
      <body suppressHydrationWarning className={`${inter.className} bg-body text-primary flex min-h-screen flex-col`}>
        <ThemeProvider>
          <ClientToast>
            <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: absoluteUrl('/') }} />
            <Header />
            <div className="flex-1">{children}</div>
            <Footer />
          </ClientToast>
        </ThemeProvider>
      </body>
    </html>
  )
}

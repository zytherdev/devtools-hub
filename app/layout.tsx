import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import '@fortawesome/fontawesome-free/css/all.min.css'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import './styles/globals.css'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { ClientToast } from './components/ToastWrapper'
import '@zyther/ggl-translate/styles'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'DevTools Hub · Developer Toolkit',
  description: 'A focused collection of free developer tools for formatting, inspecting, converting, and generating code and data.',
  keywords: 'developer tools, formatter, converter, generator, JSON, CSS, JavaScript, security utilities',
  authors: [{ name: 'DevTools Hub Team' }],
  metadataBase: new URL('https://devtools.zyther.dev'),
  openGraph: {
    title: 'DevTools Hub · Developer Toolkit',
    description: 'Practical browser-based utilities for the small things that slow down your development flow.',
    url: 'https://devtools.zyther.dev',
    siteName: 'DevTools Hub',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DevTools Hub · Developer Toolkit',
    description: 'Practical browser-based utilities for everyday development.',
    images: ['/og-image.png'],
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
            <Header />
            <div className="flex-1">{children}</div>
            <Footer />
          </ClientToast>
        </ThemeProvider>
      </body>
    </html>
  )
}

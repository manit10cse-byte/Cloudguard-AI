
import type { Metadata } from 'next'
import { Inter, Orbitron } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const orbitron = Orbitron({
  subsets: ['latin'],
  variable: '--font-orbitron',
  weight: ['700', '900'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'CloudGuard AI — Disaster Management Decision Support',
  description:
    'Government disaster management decision-support dashboard. AI-assisted risk intelligence using Open-Meteo weather data. Prototype — not an official government system.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${orbitron.variable}`}>
      <body className={inter.className}>{children}</body>
    </html>
  )
}

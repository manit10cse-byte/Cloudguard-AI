import type { Metadata } from 'next'
import './globals.css'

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Orbitron:wght@700;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

interface Profile {
  full_name: string | null
  role: string | null
  avatar_url: string | null
}

interface Props {
  user: User
  profile: Profile | null
  children: React.ReactNode
}

const tabs = [
  { id: 'dashboard', label: '📊 Dashboard',    href: '/dashboard' },
  { id: 'map',       label: '🗺 Risk Map',      href: '/dashboard/map' },
  { id: 'chat',      label: '🤖 AI Advisor',   href: '/dashboard/chat' },
  { id: 'alerts',    label: '📌 Saved Alerts', href: '/dashboard/alerts' },
  { id: 'historical',label: '📈 Historical',   href: '/dashboard/historical' },
]

export default function DashboardShell({ user, profile, children }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const displayName = profile?.full_name || user.email?.split('@')[0] || 'User'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* ── HEADER ── */}
      <header className="header">
        <div className="header-left">
          <div className="logo-icon">⛈</div>
          <div>
            <div className="logo-text">CloudGuard<span>AI</span></div>
            <div className="logo-sub">Disaster Mgmt. Decision Support · Prototype v1.0</div>
          </div>
        </div>

        <div className="header-center">
          <div className="system-status">
            <span className="sys-dot" />
            <span>Open-Meteo Live · AI Engine Active</span>
          </div>
        </div>

        <div className="header-right">
          <div className="prototype-pill">PROTOTYPE</div>
          <button
            id="signout-btn"
            className="user-btn"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            👤 {displayName} {signingOut ? '...' : '↗'}
          </button>
        </div>
      </header>

      {/* ── DISCLAIMER BAR ── */}
      <div className="system-disclaimer-bar">
        <span className="disc-icon">ℹ</span>
        <span>
          <strong>PROTOTYPE — FOR DEMONSTRATION &amp; DEVELOPMENT PURPOSES ONLY.</strong>{' '}
          AI risk estimates are experimental and are <strong>NOT</strong> official IMD forecasts.
          For verified warnings:{' '}
          <a href="https://mausam.imd.gov.in" target="_blank" rel="noreferrer">mausam.imd.gov.in</a>
          &nbsp;·&nbsp; NDMA Helpline: 1078
        </span>
      </div>

      {/* ── TAB NAV ── */}
      <nav className="tab-nav">
        {tabs.map(tab => (
          <Link
            key={tab.id}
            href={tab.href}
            id={`tab-${tab.id}`}
            className={`tab-btn ${pathname === tab.href ? 'active' : ''}`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {/* ── PAGE CONTENT ── */}
      <main className="main" style={{ flex: 1 }}>
        {children}
      </main>
    </div>
  )
}

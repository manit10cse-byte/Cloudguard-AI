'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

const splashMessages = [
  'Initializing decision support engine...',
  'Loading weather model...',
  'Connecting to Open-Meteo API...',
  'Calibrating experimental AI model...',
  'System ready!',
]

export default function Home() {
  const router = useRouter()
  const [msgIdx, setMsgIdx] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIdx(i => {
        if (i < splashMessages.length - 1) return i + 1
        clearInterval(interval)
        return i
      })
    }, 500)

    const timeout = setTimeout(() => router.push('/dashboard'), 2800)
    return () => { clearInterval(interval); clearTimeout(timeout) }
  }, [router])

  return (
    <div className="splash">
      <div className="splash-content">
        <div className="splash-icon">⛈</div>
        <h1 className="splash-title">
          CloudGuard<span>AI</span>
        </h1>
        <p className="splash-sub">Government Disaster Management Decision Support</p>
        <div className="splash-loader">
          <div className="splash-bar" />
        </div>
        <p className="splash-status">{splashMessages[msgIdx]}</p>
      </div>
    </div>
  )
}

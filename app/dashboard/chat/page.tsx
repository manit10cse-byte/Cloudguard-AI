'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface ChatSession {
  id: string
  title: string
  created_at: string
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export default function ChatPage() {
  const supabase = createClient()
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSession, setActiveSession] = useState<string | null>(null)
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Load sessions on mount
  useEffect(() => { loadSessions() }, [])

  async function loadSessions() {
    setLoadingSessions(true)
    const { data } = await supabase
      .from('chat_sessions')
      .select('id, title, created_at')
      .order('updated_at', { ascending: false })
      .limit(30)
    setSessions(data ?? [])
    setLoadingSessions(false)
  }

  async function createNewSession() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data, error } = await supabase
      .from('chat_sessions')
      .insert({ user_id: user.id, title: 'New Chat' })
      .select()
      .single()
    if (!error && data) {
      setSessions(prev => [data, ...prev])
      setActiveSession(data.id)
      setMessages([])
    }
  }

  async function loadSessionMessages(sessionId: string) {
    setActiveSession(sessionId)
    const { data } = await supabase
      .from('chat_messages')
      .select('role, content, created_at')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
    if (data) {
      setMessages(data.map((m, i) => ({
        id: String(i),
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })))
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    const text = input.trim()
    if (!text || isLoading) return

    // Auto-create session
    let sessionId = activeSession
    if (!sessionId) {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('chat_sessions')
        .insert({ user_id: user.id, title: 'New Chat' })
        .select()
        .single()
      if (data) {
        setSessions(prev => [data, ...prev])
        setActiveSession(data.id)
        sessionId = data.id
      }
    }

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInput('')
    setIsLoading(true)

    // Placeholder for streaming response
    const assistantId = (Date.now() + 1).toString()
    setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }])

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ role: m.role, content: m.content })),
          sessionId,
        }),
      })

      if (!res.ok || !res.body) throw new Error('API error')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let fullText = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        fullText += decoder.decode(value, { stream: true })
        setMessages(prev =>
          prev.map(m => m.id === assistantId ? { ...m, content: fullText } : m)
        )
      }
    } catch (err) {
      console.error('Chat error:', err)
      setMessages(prev =>
        prev.map(m => m.id === assistantId
          ? { ...m, content: '⚠ Error connecting to AI. Please try again.' }
          : m
        )
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(e as unknown as React.FormEvent)
    }
  }

  const suggestedQuestions = [
    'What are the key indicators of a cloudburst risk?',
    'How does rainfall intensity affect flood risk in Himachal Pradesh?',
    'What actions should a district official take at HIGH risk levels?',
    'Which districts in HP are most vulnerable to cloudbursts?',
  ]

  return (
    <div className="chat-page">
      {/* ── SIDEBAR ── */}
      <div className="chat-sidebar">
        <div className="chat-sidebar-header">
          <button
            id="new-chat-btn"
            className="btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={createNewSession}
          >
            + New Chat
          </button>
        </div>
        <div className="chat-sessions-list">
          {loadingSessions ? (
            [1,2,3].map(i => (
              <div key={i} className="skeleton" style={{ height: 38, marginBottom: 6 }} />
            ))
          ) : sessions.length === 0 ? (
            <div style={{ padding: 12, fontSize: 12, color: 'var(--text3)', textAlign: 'center' }}>
              No chats yet. Start one!
            </div>
          ) : (
            sessions.map(s => (
              <div
                key={s.id}
                id={`session-${s.id}`}
                className={`session-item ${activeSession === s.id ? 'active' : ''}`}
                onClick={() => loadSessionMessages(s.id)}
                title={s.title}
              >
                💬 {s.title}
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── MAIN CHAT ── */}
      <div className="chat-main">
        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="chat-empty">
              <div className="chat-empty-icon">🤖</div>
              <h3>CloudGuard AI Advisor</h3>
              <p style={{ fontSize: 13, color: 'var(--text3)', maxWidth: 400 }}>
                Ask me about disaster risk assessment, cloudburst indicators,
                preparedness protocols, or Himachal Pradesh weather patterns.
              </p>
              <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 8, width: '100%', maxWidth: 480 }}>
                {suggestedQuestions.map(q => (
                  <button
                    key={q}
                    className="btn-ghost"
                    style={{ textAlign: 'left', fontSize: 13 }}
                    onClick={() => setInput(q)}
                  >
                    💡 {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg, i) => (
                <div key={msg.id} className={`msg-row ${msg.role}`}>
                  <div className="msg-avatar">
                    {msg.role === 'user' ? '👤' : '🤖'}
                  </div>
                  <div className={`msg-bubble ${isLoading && i === messages.length - 1 && msg.role === 'assistant' && !msg.content ? 'streaming' : ''}`}>
                    {msg.content
                      ? msg.content.split('\n').map((line, j) => (
                        <span key={j}>
                          {line}
                          {j < msg.content.split('\n').length - 1 && <br />}
                        </span>
                      ))
                      : <span className="streaming-dots">●●●</span>
                    }
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Disclaimer */}
        <div style={{ padding: '4px 16px', fontSize: 11, color: 'var(--text3)', textAlign: 'center', borderTop: '1px solid var(--glass-border)' }}>
          ⚠ AI responses are experimental estimates. Always verify with IMD / NDMA for official decisions.
        </div>

        {/* Input */}
        <div className="chat-input-area">
          <form onSubmit={sendMessage} className="chat-input-row">
            <textarea
              id="chat-input"
              className="chat-input"
              rows={2}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about cloudburst risk, flood preparedness, weather patterns... (Enter to send)"
              disabled={isLoading}
            />
            <button
              id="chat-send-btn"
              type="submit"
              className="chat-send-btn"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
            >
              {isLoading ? '⏳' : '➤'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

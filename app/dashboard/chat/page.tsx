'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
  const supabase = useMemo(() => createClient(), [])

  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSession, setActiveSession] = useState<string | null>(null)
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messageIdRef = useRef(0)

  // Generate unique message IDs without using Date.now().
  const generateMessageId = (role: Message['role']) => {
    messageIdRef.current += 1
    return `${role}-${messageIdRef.current}`
  }

  // Auto-scroll to the latest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Load previous chat sessions.
  const loadSessions = useCallback(async () => {
    setLoadingSessions(true)

    try {
      const { data, error: sessionError } = await supabase
        .from('chat_sessions')
        .select('id, title, created_at')
        .order('updated_at', { ascending: false })
        .limit(30)

      if (sessionError) {
        throw sessionError
      }

      setSessions(data ?? [])
    } catch (err) {
      console.error('Failed to load chat sessions:', err)
      setError('Unable to load chat history.')
    } finally {
      setLoadingSessions(false)
    }
  }, [supabase])

  useEffect(() => {
  let isMounted = true

  const fetchInitialSessions = async () => {
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('id, title, created_at')
      .order('updated_at', { ascending: false })
      .limit(30)

    if (!isMounted) return

    if (error) {
      console.error('Error loading chat sessions:', error)
    }

    setSessions(data ?? [])
    setLoadingSessions(false)
  }

  void fetchInitialSessions()

  return () => {
    isMounted = false
  }
}, [supabase])

  // Create a new chat session.
  async function createNewSession() {
    if (isLoading) return

    setError(null)

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        throw new Error('Please sign in to start a chat.')
      }

      const { data, error: insertError } = await supabase
        .from('chat_sessions')
        .insert({
          user_id: user.id,
          title: 'New Chat',
        })
        .select('id, title, created_at')
        .single()

      if (insertError) {
        throw insertError
      }

      setSessions(prev => [data, ...prev])
      setActiveSession(data.id)
      setMessages([])
      setInput('')
    } catch (err) {
      console.error('Failed to create chat:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create a new chat.'
      )
    }
  }

  // Load messages from a selected session.
  async function loadSessionMessages(sessionId: string) {
    if (isLoading) return

    setError(null)
    setActiveSession(sessionId)
    setMessages([])

    try {
      const { data, error: messageError } = await supabase
        .from('chat_messages')
        .select('role, content, created_at')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true })

      if (messageError) {
        throw messageError
      }

      const loadedMessages: Message[] = (data ?? [])
        .filter(
          m => m.role === 'user' || m.role === 'assistant'
        )
        .map(m => ({
          id: generateMessageId(m.role as Message['role']),
          role: m.role as Message['role'],
          content: m.content,
        }))

      setMessages(loadedMessages)
    } catch (err) {
      console.error('Failed to load messages:', err)
      setError('Unable to load messages from this chat.')
    }
  }

  // Send a message to the AI.
  async function sendMessage() {
    const text = input.trim()

    if (!text || isLoading) return

    setError(null)

    setIsLoading(true)

    let sessionId = activeSession

    const userMessage: Message = {
      id: generateMessageId('user'),
      role: 'user',
      content: text,
    }

    const assistantId = generateMessageId('assistant')

    try {
      // Verify the currently authenticated user.
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        throw new Error('Please sign in before sending a message.')
      }

      // Automatically create a session if none is selected.
      if (!sessionId) {
        const { data, error: insertError } = await supabase
          .from('chat_sessions')
          .insert({
            user_id: user.id,
            title: text.slice(0, 50) || 'New Chat',
          })
          .select('id, title, created_at')
          .single()

        if (insertError) {
          throw insertError
        }

        sessionId = data.id

        setSessions(prev => [data, ...prev])
        setActiveSession(data.id)
      }

      const updatedMessages = [...messages, userMessage]

      setMessages([
        ...updatedMessages,
        {
          id: assistantId,
          role: 'assistant',
          content: '',
        },
      ])

      setInput('')

      // Send the request to the chat API.
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: updatedMessages.map(message => ({
            role: message.role,
            content: message.content,
          })),
          sessionId,
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(
          errorText || `Chat API error (${response.status})`
        )
      }

      if (!response.body) {
        throw new Error('The AI response stream is unavailable.')
      }

      // Read the streamed AI response.
      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()

        if (done) break

        const chunk = decoder.decode(value, { stream: true })

        if (chunk) {
          setMessages(prev =>
            prev.map(message =>
              message.id === assistantId
                ? {
                    ...message,
                    content: message.content + chunk,
                  }
                : message
            )
          )
        }
      }

      // Flush any remaining decoder data.
      const remainingText = decoder.decode()

      if (remainingText) {
        setMessages(prev =>
          prev.map(message =>
            message.id === assistantId
              ? {
                  ...message,
                  content: message.content + remainingText,
                }
              : message
          )
        )
      }

      // Refresh the session list to update its ordering.
      void loadSessions()

    } catch (err) {
      console.error('Chat error:', err)

      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Error connecting to AI. Please try again.'

      setError(errorMessage)

      setMessages(prev =>
        prev.map(message =>
          message.id === assistantId
            ? {
                ...message,
                content: '⚠ ' + errorMessage,
              }
            : message
        )
      )
    } finally {
      setIsLoading(false)
    }
  }

  // Handle Enter to send and Shift + Enter for a new line.
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void sendMessage()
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

      {/* SIDEBAR */}
      <div className="chat-sidebar">

        <div className="chat-sidebar-header">
          <button
            id="new-chat-btn"
            className="btn-primary"
            style={{
              width: '100%',
              justifyContent: 'center',
            }}
            onClick={() => void createNewSession()}
            disabled={isLoading}
          >
            + New Chat
          </button>
        </div>

        <div className="chat-sessions-list">

          {loadingSessions ? (
            [1, 2, 3].map(i => (
              <div
                key={i}
                className="skeleton"
                style={{
                  height: 38,
                  marginBottom: 6,
                }}
              />
            ))
          ) : sessions.length === 0 ? (
            <div style={{
              padding: 12,
              fontSize: 12,
              color: 'var(--text3)',
              textAlign: 'center',
            }}>
              No chats yet. Start one!
            </div>
          ) : (
            sessions.map(session => (
              <div
                key={session.id}
                id={`session-${session.id}`}
                className={`session-item ${
                  activeSession === session.id ? 'active' : ''
                }`}
                onClick={() => void loadSessionMessages(session.id)}
                title={session.title}
                role="button"
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    void loadSessionMessages(session.id)
                  }
                }}
              >
                💬 {session.title}
              </div>
            ))
          )}

        </div>
      </div>

      {/* MAIN CHAT */}
      <div className="chat-main">

        <div className="chat-messages">

          {messages.length === 0 ? (
            <div className="chat-empty">

              <div className="chat-empty-icon">🤖</div>

              <h3>CloudGuard AI Advisor</h3>

              <p style={{
                fontSize: 13,
                color: 'var(--text3)',
                maxWidth: 400,
              }}>
                Ask me about disaster risk assessment, cloudburst indicators,
                preparedness protocols, or Himachal Pradesh weather patterns.
              </p>

              <div style={{
                marginTop: 24,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                width: '100%',
                maxWidth: 480,
              }}>
                {suggestedQuestions.map(question => (
                  <button
                    key={question}
                    className="btn-ghost"
                    style={{
                      textAlign: 'left',
                      fontSize: 13,
                    }}
                    onClick={() => setInput(question)}
                    disabled={isLoading}
                  >
                    💡 {question}
                  </button>
                ))}
              </div>

            </div>
          ) : (
            <>
              {messages.map(message => (
                <div
                  key={message.id}
                  className={`msg-row ${message.role}`}
                >
                  <div className="msg-avatar">
                    {message.role === 'user' ? '👤' : '🤖'}
                  </div>

                  <div className={`msg-bubble ${
                    isLoading &&
                    message.id === messages[messages.length - 1]?.id &&
                    message.role === 'assistant' &&
                    !message.content
                      ? 'streaming'
                      : ''
                  }`}>

                    {message.content ? (
                      message.content.split('\n').map((line, index, lines) => (
                        <span key={index}>
                          {line}
                          {index < lines.length - 1 && <br />}
                        </span>
                      ))
                    ) : (
                      <span className="streaming-dots">●●●</span>
                    )}

                  </div>
                </div>
              ))}

              <div ref={messagesEndRef} />
            </>
          )}

        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div
            role="alert"
            style={{
              padding: '8px 16px',
              fontSize: 12,
              color: '#ef4444',
              textAlign: 'center',
            }}
          >
            {error}
          </div>
        )}

        {/* DISCLAIMER */}
        <div style={{
          padding: '4px 16px',
          fontSize: 11,
          color: 'var(--text3)',
          textAlign: 'center',
          borderTop: '1px solid var(--glass-border)',
        }}>
          ⚠ AI responses are experimental estimates. Always verify with IMD / NDMA for official decisions.
        </div>

        {/* INPUT */}
        <div className="chat-input-area">

          <form
            onSubmit={e => {
              e.preventDefault()
              void sendMessage()
            }}
            className="chat-input-row"
          >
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

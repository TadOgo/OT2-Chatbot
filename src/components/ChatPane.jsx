import React, { useState, useRef, useEffect } from 'react'
import ChatMessage from './ChatMessage.jsx'

export default function ChatPane({ messages, onSend, loading, runStatus, onAbort, onPause, onResume, isRunning, isPaused }) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = (e) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || loading) return
    onSend(text)
    setInput('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const runBarClass = runStatus === 'running' ? 'run-bar active'
    : runStatus === 'paused' ? 'run-bar paused'
    : runStatus === 'succeeded' ? 'run-bar succeeded'
    : runStatus === 'failed' ? 'run-bar failed'
    : 'run-bar'

  const runActive = isRunning || isPaused

  return (
    <div className="chat-area">
      {runStatus && <div className={runBarClass} />}
      <div className="chat-messages">
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: 40 }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>Welcome to Opentrons Builder</div>
            <div style={{ fontSize: 14 }}>
              Configure your deck on the left, then describe your experiment here.
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <ChatMessage key={i} message={msg} />
        ))}
        {loading && (
          <div className="chat-msg assistant" style={{ opacity: 0.6 }}>
            Thinking...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <form className="chat-input-row" onSubmit={handleSubmit}>
        <textarea
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe your experiment..."
          rows={1}
        />
        {runActive && (
          <button
            type="button"
            className={`pause-btn ${isPaused ? 'paused' : ''}`}
            onClick={isPaused ? onResume : onPause}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </button>
        )}
        <button
          type="button"
          className={`abort-btn ${runActive ? 'active' : ''}`}
          onClick={onAbort}
          disabled={!runActive}
        >
          Abort Run
        </button>
        <button type="submit" className="send-btn" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  )
}

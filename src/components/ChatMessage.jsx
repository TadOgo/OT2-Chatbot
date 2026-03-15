import React from 'react'

export default function ChatMessage({ message }) {
  const { role, content } = message

  // Simple code block rendering
  const renderContent = (text) => {
    const parts = text.split(/(```[\s\S]*?```)/g)
    return parts.map((part, i) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const inner = part.slice(3, -3)
        const newline = inner.indexOf('\n')
        const code = newline >= 0 ? inner.slice(newline + 1) : inner
        return <pre key={i}><code>{code}</code></pre>
      }
      return <span key={i}>{part}</span>
    })
  }

  return (
    <div className={`chat-msg ${role}`}>
      {renderContent(content)}
    </div>
  )
}

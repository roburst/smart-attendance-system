import { useState, useRef, useEffect } from 'react'
import api from '../api/client'
import { Send, Bot, User, Sparkles } from 'lucide-react'

const SUGGESTIONS = [
  "What is my attendance in Cloud Computing?",
  "Which assignments are pending?",
  "What CGPA do I need for 8.5 overall?",
  "Show my semester-wise performance.",
  "What is my academic risk level?",
]

export default function ChatAssistant() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hello! I'm your AI academic assistant. Ask me about attendance, assignments, CGPA, or performance." }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const sendMessage = async (text) => {
    const query = text || input
    if (!query.trim()) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: query }])
    setLoading(true)
    try {
      const res = await api.post('/chat/ask', { query })
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.response, data: res.data.data }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-6">
        <h1 className="font-display text-2xl font-bold flex items-center justify-center gap-2">
          <Sparkles className="w-6 h-6 text-accent-400" /> AI Academic Assistant
        </h1>
        <p className="text-gray-400 text-sm mt-1">Ask anything about your academics</p>
      </div>

      <div className="glass-card flex flex-col h-[calc(100vh-280px)]">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-primary-600/30' : 'bg-accent-600/30'}`}>
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`max-w-[80%] p-4 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-primary-600/20 border border-primary-500/20' : 'bg-white/5 border border-white/10'}`}>
                <p>{msg.content}</p>
                {msg.data && Object.keys(msg.data).length > 0 && (
                  <pre className="mt-2 text-xs text-gray-400 bg-black/20 rounded-lg p-2 overflow-x-auto">{JSON.stringify(msg.data, null, 2)}</pre>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent-600/30 flex items-center justify-center"><Bot className="w-4 h-4" /></div>
              <div className="p-4 rounded-2xl bg-white/5"><div className="flex gap-1"><div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" /><div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'0.1s'}} /><div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'0.2s'}} /></div></div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="p-4 border-t border-white/10">
          <div className="flex flex-wrap gap-2 mb-3">
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => sendMessage(s)} className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors">{s}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); sendMessage() }} className="flex gap-3">
            <input className="input-field flex-1" value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about attendance, assignments, CGPA..." />
            <button type="submit" disabled={loading} className="btn-primary px-4"><Send className="w-5 h-5" /></button>
          </form>
        </div>
      </div>
    </div>
  )
}

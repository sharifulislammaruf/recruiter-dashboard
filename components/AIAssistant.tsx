'use client'

import { useAI } from '@/contexts/AIContext'
import { X, Send, Sparkles, Loader2, Minimize2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useState, useRef, useEffect } from 'react'

export function AIAssistant() {
  const { isOpen, setIsOpen, messages, sendMessage, isLoading, quickActions } = useAI()
  const [input, setInput] = useState('')
  const [selectedAction, setSelectedAction] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || isLoading) return

    const action = selectedAction || undefined
    await sendMessage(input, action)
    setInput('')
    setSelectedAction(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleQuickAction = (action: string) => {
    setSelectedAction(action)
    const prompts: Record<string, string> = {
      'search': 'Find me top candidates with high match scores',
      'job-description': 'Create a job description for a healthcare position',
      'summarize': 'Summarize the latest applications',
      'query': 'Ask me anything about healthcare recruitment',
    }
    setInput(prompts[action] || '')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#2563eb]" />
            <h2 className="text-lg font-bold text-gray-900">AI Assistant</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-8 w-8 p-0"
            >
              <Minimize2 className="h-4 w-4 text-gray-500" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4 text-gray-500" />
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="px-6 py-3 border-b border-gray-100 flex flex-wrap gap-2">
          {quickActions.map((action) => (
            <button
              key={action.action}
              onClick={() => handleQuickAction(action.action)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
                selectedAction === action.action
                  ? 'bg-[#2563eb] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 min-h-[300px] max-h-[400px]">
          {messages.length === 0 ? (
            <div className="text-center text-gray-400 py-12">
              <Sparkles className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">Ask me anything about your candidates, jobs, or applications!</p>
              <p className="text-xs mt-1">Try one of the quick actions above</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    msg.type === 'user'
                      ? 'bg-[#2563eb] text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  {msg.data && msg.type === 'assistant' && (
                    <div className="mt-2 pt-2 border-t border-gray-200 text-xs text-gray-500">
                      <pre className="whitespace-pre-wrap">{JSON.stringify(msg.data, null, 2)}</pre>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-lg px-4 py-2">
                <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="px-6 py-4 border-t border-gray-200">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your question..."
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all"
              disabled={isLoading}
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="flex items-center gap-2"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
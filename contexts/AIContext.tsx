'use client'

import { createContext, useContext, useState, useEffect } from 'react'

interface AIMessage {
  id: string
  type: 'user' | 'assistant'
  content: string
  data?: any
  timestamp: Date
}

interface AIContextType {
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  messages: AIMessage[]
  sendMessage: (message: string, action?: string) => Promise<void>
  isLoading: boolean
  clearMessages: () => void
  quickActions: { label: string; action: string; icon: string }[]
}

const AIContext = createContext<AIContextType | undefined>(undefined)

const quickActions = [
  { label: '🔍 Search Candidates', action: 'search', icon: '🔍' },
  { label: '📝 Generate Job Description', action: 'job-description', icon: '📝' },
  { label: '📊 Summarize Application', action: 'summarize', icon: '📊' },
  { label: '💬 Ask Anything', action: 'query', icon: '💬' },
]

export function AIProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<AIMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // Listen for custom event to open AI assistant
  useEffect(() => {
    const handleOpen = () => setIsOpen(true)
    window.addEventListener('open-ai-assistant', handleOpen)
    return () => window.removeEventListener('open-ai-assistant', handleOpen)
  }, [])

  const sendMessage = async (content: string, action?: string) => {
    setIsLoading(true)

    // Add user message
    const userMessage: AIMessage = {
      id: Date.now().toString(),
      type: 'user',
      content,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMessage])

    try {
      // Call AI API
      const response = await fetch('/api/ai/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          query: content,
          action: action || 'query'
        }),
      })

      const result = await response.json()

      const assistantMessage: AIMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: result.response || 'I processed your request.',
        data: result.data,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, assistantMessage])

    } catch (error) {
      const errorMessage: AIMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        data: null,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const clearMessages = () => setMessages([])

  return (
    <AIContext.Provider value={{
      isOpen,
      setIsOpen,
      messages,
      sendMessage,
      isLoading,
      clearMessages,
      quickActions,
    }}>
      {children}
    </AIContext.Provider>
  )
}

export const useAI = () => {
  const context = useContext(AIContext)
  if (!context) {
    throw new Error('useAI must be used within AIProvider')
  }
  return context
}
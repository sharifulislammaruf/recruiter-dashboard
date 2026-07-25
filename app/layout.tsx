import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/contexts/AuthContext'
import { AIProvider } from '@/contexts/AIContext'
import { AIAssistant } from '@/components/AIAssistant'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'RecruitOS - AI-powered recruitment platform',
  description: 'AI-powered recruitment platform for healthcare staffing',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <AuthProvider>
          <AIProvider>
            {children}
            <AIAssistant />
          </AIProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
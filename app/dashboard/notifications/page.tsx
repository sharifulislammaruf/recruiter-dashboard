'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'
import {
  Bell,
  FileText,
  Calendar,
  MessageCircle,
  Sparkles,
  CheckCircle,
  Clock,
  XCircle,
  UserCheck,
  AlertCircle,
  Eye,
  Check,
  Filter,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface Notification {
  id: string
  type: 'application' | 'interview' | 'followup' | 'status_change' | 'ai_match'
  title: string
  message: string
  link: string
  read: boolean
  created_at: string
}

// Mock notifications - these would come from Supabase
const mockNotifications: Notification[] = [
  {
    id: '1',
    type: 'application',
    title: 'New Application Received',
    message: 'Sarah Johnson applied for Registered Nurse (ICU)',
    link: '/dashboard/applications/1',
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
  },
  {
    id: '2',
    type: 'ai_match',
    title: 'AI Match Alert',
    message: 'Emily Davis is a 90% match for Medical-Surgical Registered Nurse',
    link: '/dashboard/applications/2',
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: '3',
    type: 'interview',
    title: 'Interview Scheduled',
    message: 'Interview with Michael Chen scheduled for tomorrow at 2:00 PM',
    link: '/dashboard/interviews/1',
    read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: '4',
    type: 'status_change',
    title: 'Status Updated',
    message: 'John Doe has been shortlisted for Emergency Room RN',
    link: '/dashboard/applications/3',
    read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: '5',
    type: 'followup',
    title: 'Follow-up Reminder',
    message: 'Follow-up with Jane Smith is due tomorrow',
    link: '/dashboard/follow-ups/1',
    read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
]

export default function NotificationsPage() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications)
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [selectedType, setSelectedType] = useState<string>('all')

  useEffect(() => {
    // In production, fetch from Supabase
    // For now, using mock data
    setLoading(false)
  }, [])

  const handleMarkAsRead = (id: string) => {
    setNotifications(notifications.map(notif =>
      notif.id === id ? { ...notif, read: true } : notif
    ))
  }

  const handleMarkAllAsRead = () => {
    setNotifications(notifications.map(notif =>
      ({ ...notif, read: true })
    ))
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'application': return FileText
      case 'interview': return Calendar
      case 'followup': return MessageCircle
      case 'status_change': return CheckCircle
      case 'ai_match': return Sparkles
      default: return Bell
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'application': return 'bg-blue-50 text-blue-600 border-blue-200'
      case 'interview': return 'bg-purple-50 text-purple-600 border-purple-200'
      case 'followup': return 'bg-orange-50 text-orange-600 border-orange-200'
      case 'status_change': return 'bg-green-50 text-green-600 border-green-200'
      case 'ai_match': return 'bg-indigo-50 text-indigo-600 border-indigo-200'
      default: return 'bg-gray-50 text-gray-600 border-gray-200'
    }
  }

  const formatTime = (date: string) => {
    const diff = Date.now() - new Date(date).getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return new Date(date).toLocaleDateString()
  }

  const getFilteredNotifications = () => {
    let filtered = notifications

    if (filter === 'unread') {
      filtered = filtered.filter(n => !n.read)
    } else if (filter === 'read') {
      filtered = filtered.filter(n => n.read)
    }

    if (selectedType !== 'all') {
      filtered = filtered.filter(n => n.type === selectedType)
    }

    return filtered
  }

  const filteredNotifications = getFilteredNotifications()
  const unreadCount = notifications.filter(n => !n.read).length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2563eb] border-t-transparent"></div>
          <p className="text-sm text-gray-500">Loading notifications...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Bell className="h-6 w-6 text-[#2563eb]" />
            Notifications
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllAsRead}
              className="flex items-center gap-2"
            >
              <Check className="h-4 w-4" />
              Mark All as Read
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              filter === 'all'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              filter === 'unread'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Unread
          </button>
          <button
            onClick={() => setFilter('read')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              filter === 'read'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Read
          </button>
        </div>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 focus:ring-2 focus:ring-[#2563eb] focus:border-transparent"
        >
          <option value="all">All Types</option>
          <option value="application">Applications</option>
          <option value="ai_match">AI Matches</option>
          <option value="interview">Interviews</option>
          <option value="followup">Follow-ups</option>
          <option value="status_change">Status Changes</option>
        </select>
      </div>

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Bell className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">All caught up!</h3>
          <p className="text-gray-500">
            {filter === 'unread' 
              ? 'You have no unread notifications'
              : 'No notifications to show'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredNotifications.map((notification) => {
            const Icon = getTypeIcon(notification.type)
            const colorClass = getTypeColor(notification.type)

            return (
              <div
                key={notification.id}
                className={`bg-white rounded-xl border ${
                  notification.read ? 'border-gray-200' : 'border-blue-200 shadow-sm'
                } p-4 hover:shadow-md transition-shadow duration-200`}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className={`p-2.5 rounded-lg border ${colorClass}`}>
                    <Icon className="h-5 w-5" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className={`text-sm font-semibold ${
                          notification.read ? 'text-gray-700' : 'text-gray-900'
                        }`}>
                          {notification.title}
                        </h4>
                        <p className="text-sm text-gray-600 mt-0.5">
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1.5">
                          {formatTime(notification.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {!notification.read && (
                          <span className="h-2 w-2 rounded-full bg-[#2563eb] animate-pulse"></span>
                        )}
                        <Link href={notification.link}>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                          >
                            <Eye className="h-4 w-4 text-gray-400 hover:text-[#2563eb]" />
                          </Button>
                        </Link>
                        {!notification.read && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => handleMarkAsRead(notification.id)}
                          >
                            <Check className="h-4 w-4 text-gray-400 hover:text-green-600" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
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
  Eye,
  Check,
  Filter,
  RefreshCw,
  UserPlus,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface Notification {
  id: string
  user_id: string
  type: 'candidate' | 'application' | 'interview' | 'followup' | 'status_change' | 'ai_match'
  title: string
  message: string
  link: string
  read: boolean
  created_at: string
}

export default function NotificationsPage() {
  const { user } = useAuth()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [selectedType, setSelectedType] = useState<string>('all')

  useEffect(() => {
    if (user) {
      fetchNotifications()
    }
  }, [user])

  // Real-time subscription for new notifications
  useEffect(() => {
    if (!user) return

    const subscription = supabase
      .channel('notifications-channel')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setNotifications(prev => [payload.new as Notification, ...prev])
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [user])

  const fetchNotifications = async () => {
    if (!user) return

    try {
      setLoading(true)

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error

      setNotifications(data || [])
    } catch (error) {
      console.error('Error fetching notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsRead = async (id: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id)

      if (error) throw error

      setNotifications(notifications.map(notif =>
        notif.id === id ? { ...notif, read: true } : notif
      ))
    } catch (error) {
      console.error('Error marking as read:', error)
    }
  }

  const handleMarkAllAsRead = async () => {
    if (!user) return

    try {
      const unreadIds = notifications.filter(n => !n.read).map(n => n.id)
      
      if (unreadIds.length === 0) return

      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .in('id', unreadIds)

      if (error) throw error

      setNotifications(notifications.map(notif =>
        ({ ...notif, read: true })
      ))
    } catch (error) {
      console.error('Error marking all as read:', error)
    }
  }

  const handleRefresh = async () => {
    await fetchNotifications()
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'candidate': return UserPlus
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
      case 'candidate': return 'bg-green-50 text-green-600 border-green-200'
      case 'application': return 'bg-blue-50 text-blue-600 border-blue-200'
      case 'interview': return 'bg-purple-50 text-purple-600 border-purple-200'
      case 'followup': return 'bg-orange-50 text-orange-600 border-orange-200'
      case 'status_change': return 'bg-yellow-50 text-yellow-600 border-yellow-200'
      case 'ai_match': return 'bg-indigo-50 text-indigo-600 border-indigo-200'
      default: return 'bg-gray-50 text-gray-600 border-gray-200'
    }
  }

  const formatTime = (date: string) => {
    if (!date) return 'Just now'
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
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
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
          <option value="candidate">Candidates</option>
          <option value="application">Applications</option>
          <option value="interview">Interviews</option>
          <option value="followup">Follow-ups</option>
          <option value="status_change">Status Changes</option>
          <option value="ai_match">AI Matches</option>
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
          <p className="text-xs text-gray-400 mt-2">
            Notifications will appear when candidates are added or events occur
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
                  <div className={`p-2.5 rounded-lg border ${colorClass}`}>
                    <Icon className="h-5 w-5" />
                  </div>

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
                        {notification.link && (
  <Link
    href={notification.link}
    className="h-8 w-8 p-0 inline-flex items-center justify-center rounded-md hover:bg-gray-100 transition-colors"
    onClick={() => {
      if (!notification.read) {
        handleMarkAsRead(notification.id)
      }
    }}
  >
    <Eye className="h-4 w-4 text-gray-400 hover:text-[#2563eb]" />
  </Link>
)}
                        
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
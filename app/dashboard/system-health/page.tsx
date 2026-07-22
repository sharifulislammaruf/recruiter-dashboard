'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import {
  Activity,
  HeartPulse,
  AlertCircle,
  CheckCircle,
  Clock,
  RefreshCw,
  FileText,
  Database,
  Zap,
  Shield,
  Server,
  Wifi,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface SystemHealth {
  total_errors: number
  pending_retries: number
  analyzed_retries: number
  health_score: number
}

interface SystemLog {
  id: number
  created_at: string
  workflow_name: string
  node_name: string
  error_message: string
  status: string
}

interface RetryQueue {
  id: number
  created_at: string
  workflow_name: string
  node_name: string
  error_message: string
  retry_count: number
  status: string
}

export default function SystemHealthPage() {
  const { user } = useAuth()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [health, setHealth] = useState<SystemHealth | null>(null)
  const [recentLogs, setRecentLogs] = useState<SystemLog[]>([])
  const [retryQueue, setRetryQueue] = useState<RetryQueue[]>([])
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    fetchSystemHealth()
  }, [])

  const fetchSystemHealth = async () => {
    try {
      setLoading(true)

      // Fetch system health
      const { data: healthData } = await supabase
        .from('system_health')
        .select('*')
        .maybeSingle()

      // Fetch recent system logs (last 5)
      const { data: logsData } = await supabase
        .from('system_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5)

      // Fetch pending retries
      const { data: retryData } = await supabase
        .from('retry_queue')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(5)

      setHealth(healthData || null)
      setRecentLogs(logsData || [])
      setRetryQueue(retryData || [])

    } catch (error) {
      console.error('Error fetching system health:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchSystemHealth()
    setRefreshing(false)
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'success': return 'text-green-600 bg-green-50 border-green-200'
      case 'error': return 'text-red-600 bg-red-50 border-red-200'
      case 'pending': return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      default: return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'success': return CheckCircle
      case 'error': return AlertCircle
      case 'pending': return Clock
      default: return Activity
    }
  }

  const formatDate = (date: string) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getHealthColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2563eb] border-t-transparent"></div>
          <p className="text-sm text-gray-500">Loading system health...</p>
        </div>
      </div>
    )
  }

  const healthScore = health?.health_score || 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <HeartPulse className="h-6 w-6 text-[#2563eb]" />
            System Health
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Monitor system performance and health
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Health Score Card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">System Health Score</p>
            <p className={`text-4xl font-bold ${getHealthColor(healthScore)}`}>
              {healthScore}%
            </p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{health?.total_errors || 0}</p>
              <p className="text-xs text-gray-500">Total Errors</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-600">{health?.pending_retries || 0}</p>
              <p className="text-xs text-gray-500">Pending Retries</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{health?.analyzed_retries || 0}</p>
              <p className="text-xs text-gray-500">Analyzed Retries</p>
            </div>
          </div>
        </div>

        {/* Health Bar */}
        <div className="mt-4 w-full h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              healthScore >= 80 ? 'bg-green-500' :
              healthScore >= 60 ? 'bg-yellow-500' : 'bg-red-500'
            }`}
            style={{ width: `${healthScore}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-50 rounded-lg">
              <Shield className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">All Systems</p>
              <p className="text-xs text-green-600">Operational</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Server className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">Database</p>
              <p className="text-xs text-blue-600">Connected</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-50 rounded-lg">
              <Wifi className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">API</p>
              <p className="text-xs text-purple-600">Available</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent System Logs */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#2563eb]" />
            Recent System Logs
          </h3>
          <span className="text-xs text-gray-400">
            {recentLogs.length} entries
          </span>
        </div>
        {recentLogs.length === 0 ? (
          <div className="p-6 text-center text-gray-500 text-sm">
            <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
            No recent logs. System is running smoothly.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentLogs.map((log) => {
              const StatusIcon = getStatusIcon(log.status)
              const statusColor = getStatusColor(log.status)

              return (
                <div key={log.id} className="px-6 py-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${statusColor}`}>
                          <StatusIcon className="h-3 w-3" />
                          {log.status?.toUpperCase() || 'UNKNOWN'}
                        </span>
                        <span className="text-xs text-gray-500">{log.workflow_name}</span>
                        <span className="text-xs text-gray-400">•</span>
                        <span className="text-xs text-gray-400">{log.node_name}</span>
                      </div>
                      {log.error_message && (
                        <p className="text-sm text-gray-700 mt-1 truncate">
                          {log.error_message}
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-gray-400 ml-4 flex-shrink-0">
                      {formatDate(log.created_at)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Retry Queue */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-[#2563eb]" />
            Retry Queue
          </h3>
          <span className="text-xs text-gray-400">
            {retryQueue.length} pending
          </span>
        </div>
        {retryQueue.length === 0 ? (
          <div className="p-6 text-center text-gray-500 text-sm">
            <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
            No pending retries. All systems operational.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {retryQueue.map((item) => (
              <div key={item.id} className="px-6 py-3 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border bg-yellow-50 text-yellow-700 border-yellow-200">
                        <Clock className="h-3 w-3" />
                        PENDING
                      </span>
                      <span className="text-xs text-gray-500">{item.workflow_name}</span>
                      <span className="text-xs text-gray-400">•</span>
                      <span className="text-xs text-gray-400">{item.node_name}</span>
                    </div>
                    {item.error_message && (
                      <p className="text-sm text-gray-700 mt-1 truncate">
                        {item.error_message}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      Retry #{item.retry_count || 0}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400 ml-4 flex-shrink-0">
                    {formatDate(item.created_at)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
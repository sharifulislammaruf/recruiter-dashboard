'use client'

import { useEffect, useState } from 'react'
import { generateMatchReason } from '@/lib/ai-helpers'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import {
  Briefcase,
  Users,
  FileText,
  CheckCircle,
  Clock,
  XCircle,
  UserCheck,
  Award,
  Sparkles,
  Activity,
  Zap,
  HeartPulse,
  TrendingUp,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface DashboardStats {
  totalJobs: number
  totalCandidates: number
  totalApplications: number
  shortlisted: number
  review: number
  rejected: number
  placed: number
  matched: number
  healthScore: number
  pendingFollowups: number
  upcomingInterviews: number
  highMatchCount: number
}

interface RecentApplication {
  id: number
  candidate_name: string
  job_title: string
  ai_score: number
  match_reason: string
  status: string
  applied_date: string
  strengths: string[]
  gaps: string[]
}

interface ActivityItem {
  id: string
  type: 'application' | 'interview' | 'followup' | 'job' | 'system'
  title: string
  description: string
  time: string
}

export default function DashboardPage() {
  const { user } = useAuth()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<DashboardStats>({
    totalJobs: 0,
    totalCandidates: 0,
    totalApplications: 0,
    shortlisted: 0,
    review: 0,
    rejected: 0,
    placed: 0,
    matched: 0,
    healthScore: 100,
    pendingFollowups: 0,
    upcomingInterviews: 0,
    highMatchCount: 0,
  })
  const [recentApplications, setRecentApplications] = useState<RecentApplication[]>([])
  const [activities, setActivities] = useState<ActivityItem[]>([])

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      const [
        { data: overviewData },
        { data: operationsData },
        { data: healthData },
        { data: recentAppsData },
        { data: followupsData, count: followupsCount },
        { data: interviewsData, count: interviewsCount },
        { data: highMatchData, count: highMatchCount },
        { data: matchedData, count: matchedCount },
      ] = await Promise.all([
        supabase.from('recruitment_overview').select('*').maybeSingle(),
        supabase.from('recruiter_operations').select('*').maybeSingle(),
        supabase.from('system_health').select('*').maybeSingle(),
        supabase
          .from('applications')
          .select(`
            id,
            ai_score,
            status,
            match_score,
            matched_at,
            strengths,
            gaps,
            candidates!inner (
              full_name,
              skills,
              years_experience,
              license_type,
              specialty
            ),
            jobs!inner (
              job_title,
              required_skills,
              experience_required,
              license_required,
              specialty
            )
          `)
          .order('matched_at', { ascending: false })
          .limit(5),
        supabase
          .from('candidate_followups')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'pending'),
        supabase
          .from('interviews')
          .select('*', { count: 'exact', head: true })
          .gte('interview_date', new Date().toISOString()),
        supabase
          .from('applications')
          .select('*', { count: 'exact', head: true })
          .gte('ai_score', 85),
        supabase
          .from('applications')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'matched'),
      ])

      setStats({
        totalJobs: overviewData?.total_jobs || 0,
        totalCandidates: overviewData?.total_candidates || 0,
        totalApplications: overviewData?.total_applications || 0,
        shortlisted: overviewData?.shortlisted || 0,
        review: overviewData?.review || 0,
        rejected: overviewData?.rejected || 0,
        placed: overviewData?.placed || 0,
        matched: matchedCount || 0,
        healthScore: healthData?.health_score || 100,
        pendingFollowups: followupsCount || 0,
        upcomingInterviews: interviewsCount || 0,
        highMatchCount: highMatchCount || 0,
      })

      const apps = (recentAppsData || []).map((app: any) => {
        const matchData = {
          candidate_name: app.candidates?.full_name || 'Unknown',
          job_title: app.jobs?.job_title || 'Unknown',
          skills: app.candidates?.skills || [],
          experience: app.candidates?.years_experience || 0,
          license_type: app.candidates?.license_type || '',
          specialty: app.candidates?.specialty || '',
          job_skills: app.jobs?.required_skills || [],
          job_experience_required: app.jobs?.experience_required || 0,
          job_license_required: app.jobs?.license_required || '',
          job_specialty: app.jobs?.specialty || '',
          ai_score: app.ai_score || 0,
        }
        
        const matchReason = generateMatchReason(matchData)
        
        return {
          id: app.id,
          candidate_name: app.candidates?.full_name || 'Unknown',
          job_title: app.jobs?.job_title || 'Unknown',
          ai_score: app.ai_score || 0,
          match_reason: matchReason,
          status: app.status || 'pending',
          applied_date: app.matched_at ? new Date(app.matched_at).toLocaleDateString() : 'N/A',
          strengths: app.strengths || [],
          gaps: app.gaps || [],
        }
      })
      
      setRecentApplications(apps)

      const activityItems: ActivityItem[] = []

      apps.forEach((app: any) => {
        activityItems.push({
          id: `app-${app.id}`,
          type: 'application',
          title: 'New Application',
          description: `${app.candidate_name} applied for ${app.job_title} (AI Score: ${app.ai_score}%)`,
          time: new Date().toLocaleDateString(),
        })
      })

      if (interviewsData && interviewsData.length > 0) {
        activityItems.push({
          id: 'interview-1',
          type: 'interview',
          title: 'Interview Scheduled',
          description: `${interviewsData.length} interview(s) scheduled`,
          time: new Date().toLocaleDateString(),
        })
      }

      setActivities(activityItems.slice(0, 5))

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'shortlisted': return 'bg-green-100 text-green-700 border-green-200'
      case 'review': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      case 'rejected': return 'bg-red-100 text-red-700 border-red-200'
      case 'placed': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'matched': return 'bg-indigo-100 text-indigo-700 border-indigo-200'
      default: return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'shortlisted': return CheckCircle
      case 'review': return Clock
      case 'rejected': return XCircle
      case 'placed': return UserCheck
      case 'matched': return Sparkles
      default: return Clock
    }
  }

  const getAIScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-600 bg-green-50 border-green-200'
    if (score >= 70) return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    if (score > 0) return 'text-gray-600 bg-gray-50 border-gray-200'
    return 'text-gray-400 bg-gray-50 border-gray-200'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2563eb] border-t-transparent"></div>
          <p className="text-sm text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  const statCards = [
    { 
      label: 'Total Jobs', 
      value: stats.totalJobs, 
      icon: Briefcase, 
      color: 'blue',
      link: '/dashboard/jobs'
    },
    { 
      label: 'Total Candidates', 
      value: stats.totalCandidates, 
      icon: Users, 
      color: 'green',
      link: '/dashboard/candidates'
    },
    { 
      label: 'Applications', 
      value: stats.totalApplications, 
      icon: FileText, 
      color: 'purple',
      link: '/dashboard/applications'
    },
    { 
      label: 'High Match (Score > 85)', 
      value: stats.highMatchCount, 
      icon: Award, 
      color: 'orange',
      link: '/dashboard/applications?filter=high_match'
    },
  ]

  const statusBreakdown = [
    { label: 'Shortlisted', count: stats.shortlisted, color: 'bg-green-500' },
    { label: 'Review', count: stats.review, color: 'bg-yellow-500' },
    { label: 'Matched', count: stats.matched, color: 'bg-indigo-500' },
    { label: 'Rejected', count: stats.rejected, color: 'bg-red-500' },
    { label: 'Placed', count: stats.placed, color: 'bg-blue-500' },
  ]

  const maxCount = Math.max(...statusBreakdown.map(s => s.count), 1)

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-1">
              Welcome back, {user?.user_metadata?.username || user?.email?.split('@')[0] || 'User'}! 👋
            </h2>
            <p className="text-blue-100 text-sm">
              AI-powered insights for your healthcare staffing
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => window.dispatchEvent(new CustomEvent('open-ai-assistant'))}
              className="bg-white/20 hover:bg-white/30 text-white border border-white/30 flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              AI Assistant
            </Button>
            <div className="bg-white/20 backdrop-blur-sm rounded-lg px-4 py-2 text-sm flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Live Data
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          const colorClasses = {
            blue: 'bg-blue-50 text-blue-600 border-blue-100 group-hover:bg-blue-100',
            green: 'bg-green-50 text-green-600 border-green-100 group-hover:bg-green-100',
            purple: 'bg-purple-50 text-purple-600 border-purple-100 group-hover:bg-purple-100',
            orange: 'bg-orange-50 text-orange-600 border-orange-100 group-hover:bg-orange-100',
          }
          
          return (
            <Link
              key={stat.label}
              href={stat.link}
              className="group bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-all duration-200 hover:border-[#2563eb] cursor-pointer"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2.5 rounded-lg transition-colors ${colorClasses[stat.color as keyof typeof colorClasses]}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <Eye className="h-4 w-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
              <p className="text-sm text-gray-600">{stat.label}</p>
            </Link>
          )
        })}
      </div>

      {/* Application Pipeline */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#2563eb]" />
            Application Pipeline
          </h3>
          <Link href="/dashboard/applications" className="text-xs text-[#2563eb] hover:text-[#1d4ed8] font-medium flex items-center gap-1">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {statusBreakdown.map((item) => {
            const percentage = maxCount > 0 ? (item.count / maxCount) * 100 : 0
            return (
              <div key={item.label} className="text-center">
                <div className="text-2xl font-bold text-gray-900">{item.count}</div>
                <div className="text-xs text-gray-600">{item.label}</div>
                <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden mt-2">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-3 text-xs text-gray-400 text-center">
          Total: {statusBreakdown.reduce((acc, item) => acc + item.count, 0)} applications
        </div>
      </div>

      {/* AI Match Insights - With View Button */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#2563eb]" />
              AI Match Insights
              <span className="text-xs font-normal text-gray-500 ml-2">
                ({stats.highMatchCount} high matches)
              </span>
            </h3>
          </div>
          <Link href="/dashboard/applications" className="text-xs text-[#2563eb] hover:text-[#1d4ed8] font-medium flex items-center gap-1">
            View All →
          </Link>
        </div>

        {recentApplications.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">
            No AI matches yet. Applications will appear here when candidates apply.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Candidate</th>
                  <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Job</th>
                  <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">AI Score</th>
                  <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">Match Reason</th>
                  <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-left py-3 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Applied</th>
                </tr>
              </thead>
              <tbody>
                {recentApplications.map((app) => {
                  const StatusIcon = getStatusIcon(app.status)
                  const statusColor = getStatusColor(app.status)
                  const scoreColor = getAIScoreColor(app.ai_score)
                  const isPending = app.ai_score === 0 || !app.ai_score

                  return (
                    <tr key={app.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      {/* Candidate - With View Button */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <Link href={`/dashboard/applications`}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 px-2.5 text-xs flex-shrink-0"
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" />
                              View
                            </Button>
                          </Link>
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] flex items-center justify-center flex-shrink-0">
                              <span className="text-white font-medium text-xs">
                                {app.candidate_name?.charAt(0).toUpperCase() || '?'}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900 truncate max-w-[120px]">
                                {app.candidate_name}
                              </p>
                            </div>
                          </div>
                        </div>
                      </td>
                      {/* Job */}
                      <td className="py-3 px-3">
                        <p className="text-gray-900 font-medium truncate max-w-[150px]">{app.job_title}</p>
                      </td>
                      {/* AI Score */}
                      <td className="py-3 px-3">
                        {!isPending ? (
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${scoreColor}`}>
                            <Sparkles className="h-3 w-3" />
                            {app.ai_score}%
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border text-gray-400 bg-gray-50 border-gray-200">
                            <Clock className="h-3 w-3" />
                            Pending
                          </span>
                        )}
                      </td>
                      {/* Match Reason */}
                      <td className="py-3 px-3">
                        <div className="relative group">
                          <p className="text-xs text-gray-600 line-clamp-2 max-w-[200px]">
                            {app.match_reason}
                          </p>
                          {app.match_reason && app.match_reason.length > 60 && (
                            <div className="invisible group-hover:visible absolute z-50 bg-gray-900 text-white text-xs rounded-lg p-3 max-w-xs min-w-[200px] -top-2 left-0 transform -translate-y-full shadow-lg whitespace-normal">
                              {app.match_reason}
                              <div className="absolute -bottom-1 left-4 w-2 h-2 bg-gray-900 transform rotate-45"></div>
                            </div>
                          )}
                        </div>
                      </td>
                      {/* Status */}
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${statusColor}`}>
                          <StatusIcon className="h-3 w-3" />
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </span>
                      </td>
                      {/* Applied */}
                      <td className="py-3 px-3 text-xs text-gray-500">{app.applied_date}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Activity & Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#2563eb]" />
            Recent Activity
          </h3>
          {activities.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">No recent activity</p>
          ) : (
            <div className="space-y-3">
              {activities.map((item) => {
                const iconMap = {
                  application: FileText,
                  interview: Clock,
                  followup: Zap,
                  job: Briefcase,
                  system: Activity,
                }
                const Icon = iconMap[item.type] || Activity
                return (
                  <div key={item.id} className="flex items-start gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors">
                    <div className={`p-1.5 rounded-lg ${
                      item.type === 'application' ? 'bg-blue-50 text-blue-600' :
                      item.type === 'interview' ? 'bg-purple-50 text-purple-600' :
                      item.type === 'followup' ? 'bg-green-50 text-green-600' :
                      'bg-gray-50 text-gray-600'
                    }`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{item.title}</p>
                      <p className="text-sm text-gray-600">{item.description}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{item.time}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#2563eb]" />
            Quick Stats
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Pending Follow-ups</span>
              <span className="font-medium text-gray-900">{stats.pendingFollowups}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Upcoming Interviews</span>
              <span className="font-medium text-gray-900">{stats.upcomingInterviews}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">System Health</span>
              <span className="font-medium text-green-600">{stats.healthScore}%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">High Match</span>
              <span className="font-medium text-gray-900">{stats.highMatchCount}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
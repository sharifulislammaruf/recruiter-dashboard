'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'
import {
  FileText,
  Users,
  Briefcase,
  Search,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle,
  Clock,
  XCircle,
  UserCheck,
  AlertCircle,
  TrendingUp,
  Award,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface Application {
  id: number
  candidate_id: number
  job_id: number
  match_score: number
  ai_score: number
  vector_score: number
  status: string
  strengths: string[]
  gaps: string[]
  matched_at: string
  created_at: string
  candidates: {
    full_name: string
    email: string
    phone: string
    city: string
    state: string
  }
  jobs: {
    job_title: string
    company_name: string
  }
}

export default function ApplicationsPage() {
  const { user } = useAuth()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [applications, setApplications] = useState<Application[]>([])
  const [filteredApplications, setFilteredApplications] = useState<Application[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [scoreFilter, setScoreFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalApplications, setTotalApplications] = useState(0)
  const [selectedApp, setSelectedApp] = useState<Application | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const itemsPerPage = 10

  useEffect(() => {
    fetchApplications()
  }, [currentPage, statusFilter, scoreFilter])

  useEffect(() => {
    filterApplications()
  }, [searchTerm, applications])

  const fetchApplications = async () => {
    try {
      setLoading(true)

      let query = supabase
        .from('applications')
        .select(`
          *,
          candidates!inner (
            full_name,
            email,
            phone,
            city,
            state
          ),
          jobs!inner (
            job_title,
            company_name
          )
        `, { count: 'exact' })

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter)
      }

      if (scoreFilter === 'high') {
        query = query.gte('ai_score', 85)
      } else if (scoreFilter === 'medium') {
        query = query.gte('ai_score', 70).lt('ai_score', 85)
      } else if (scoreFilter === 'low') {
        query = query.lt('ai_score', 70)
      }

      const from = (currentPage - 1) * itemsPerPage
      const to = from + itemsPerPage - 1

      const { data, count, error } = await query
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) throw error

      setApplications(data || [])
      setTotalApplications(count || 0)
    } catch (error) {
      console.error('Error fetching applications:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterApplications = () => {
    if (!searchTerm.trim()) {
      setFilteredApplications(applications)
      return
    }

    const search = searchTerm.toLowerCase().trim()
    const filtered = applications.filter((app) =>
      app.candidates?.full_name?.toLowerCase().includes(search) ||
      app.jobs?.job_title?.toLowerCase().includes(search) ||
      app.jobs?.company_name?.toLowerCase().includes(search)
    )
    setFilteredApplications(filtered)
  }

  const handleViewApplication = (app: Application) => {
    setSelectedApp(app)
    setShowDetailModal(true)
  }

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('applications')
        .update({ status: newStatus })
        .eq('id', id)

      if (error) throw error

      // Update local state
      setApplications(applications.map(app => 
        app.id === id ? { ...app, status: newStatus } : app
      ))
      setFilteredApplications(filteredApplications.map(app => 
        app.id === id ? { ...app, status: newStatus } : app
      ))

      // Update selected app if in modal
      if (selectedApp && selectedApp.id === id) {
        setSelectedApp({ ...selectedApp, status: newStatus })
      }

      alert(`Application status updated to ${newStatus}!`)
    } catch (error) {
      console.error('Error updating status:', error)
      alert('Failed to update status. Please try again.')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'shortlisted': return 'bg-green-100 text-green-700 border-green-200'
      case 'review': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      case 'rejected': return 'bg-red-100 text-red-700 border-red-200'
      case 'placed': return 'bg-blue-100 text-blue-700 border-blue-200'
      default: return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'shortlisted': return CheckCircle
      case 'review': return Clock
      case 'rejected': return XCircle
      case 'placed': return UserCheck
      default: return AlertCircle
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-600 bg-green-50 border-green-200'
    if (score >= 70) return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    return 'text-gray-600 bg-gray-50 border-gray-200'
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const totalPages = Math.ceil(totalApplications / itemsPerPage)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2563eb] border-t-transparent"></div>
          <p className="text-sm text-gray-500">Loading applications...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Applications</h2>
          <p className="text-sm text-gray-500 mt-1">
            {totalApplications} application{totalApplications !== 1 ? 's' : ''} found
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1.5 rounded-lg">
            🤖 AI Powered Screening
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by candidate, job title, company..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-white text-gray-900 placeholder:text-gray-400"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setCurrentPage(1)
            }}
            className="px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-white text-gray-700"
          >
            <option value="all">All Status</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="review">Review</option>
            <option value="rejected">Rejected</option>
            <option value="placed">Placed</option>
          </select>
          <select
            value={scoreFilter}
            onChange={(e) => {
              setScoreFilter(e.target.value)
              setCurrentPage(1)
            }}
            className="px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2563eb] focus:border-transparent transition-all bg-white text-gray-700"
          >
            <option value="all">All Scores</option>
            <option value="high">High (85+)</option>
            <option value="medium">Medium (70-84)</option>
            <option value="low">Low (&lt;70)</option>
          </select>
          <Button variant="outline" className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
        </div>
      </div>

      {/* Applications Table */}
      {filteredApplications.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No applications found</h3>
          <p className="text-gray-500">
            {searchTerm || statusFilter !== 'all' || scoreFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Applications will appear here once candidates apply'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Candidate</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Job</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">AI Score</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Match</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Applied</th>
                  <th className="text-center py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((app) => {
                  const StatusIcon = getStatusIcon(app.status)
                  const statusColor = getStatusColor(app.status)
                  const scoreColor = getScoreColor(app.ai_score || 0)
                  
                  return (
                    <tr key={app.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-medium text-xs">
                              {app.candidates?.full_name?.charAt(0).toUpperCase() || '?'}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{app.candidates?.full_name || 'Unknown'}</p>
                            <p className="text-xs text-gray-400">{app.candidates?.email || 'No email'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-gray-900 font-medium">{app.jobs?.job_title || 'Unknown'}</p>
                        <p className="text-xs text-gray-400">{app.jobs?.company_name || 'Unknown'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${scoreColor}`}>
                          <Sparkles className="h-3 w-3" />
                          {app.ai_score || 0}%
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs text-gray-600">
                          {app.match_score ? `${app.match_score}%` : 'N/A'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${statusColor}`}>
                          <StatusIcon className="h-3 w-3" />
                          {app.status?.charAt(0).toUpperCase() + app.status?.slice(1) || 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-400">
                        {formatDate(app.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => handleViewApplication(app)}
                          >
                            <Eye className="h-4 w-4 text-gray-500" />
                          </Button>
                          <select
                            value={app.status}
                            onChange={(e) => handleUpdateStatus(app.id, e.target.value)}
                            className="px-2 py-1 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 focus:ring-1 focus:ring-[#2563eb] focus:border-transparent"
                          >
                            <option value="review">Review</option>
                            <option value="shortlisted">Shortlist</option>
                            <option value="rejected">Reject</option>
                            <option value="placed">Place</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Showing {((currentPage - 1) * itemsPerPage) + 1} -{' '}
            {Math.min(currentPage * itemsPerPage, totalApplications)} of {totalApplications} applications
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="flex items-center px-4 py-2 text-sm text-gray-700">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Application Detail Modal */}
      {showDetailModal && selectedApp && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] flex items-center justify-center">
                  <span className="text-white font-semibold text-lg">
                    {selectedApp.candidates?.full_name?.charAt(0).toUpperCase() || '?'}
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{selectedApp.candidates?.full_name}</h2>
                  <p className="text-sm text-gray-500">{selectedApp.jobs?.job_title} at {selectedApp.jobs?.company_name}</p>
                </div>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <span className="text-gray-500">✕</span>
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* AI Score Section */}
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 border border-blue-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700">AI Match Score</h4>
                    <p className="text-3xl font-bold text-[#2563eb]">{selectedApp.ai_score || 0}%</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Vector Score: {selectedApp.vector_score || 0}%</p>
                    <p className="text-sm text-gray-600">Match Score: {selectedApp.match_score || 0}%</p>
                  </div>
                </div>
              </div>

              {/* Strengths & Gaps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedApp.strengths && selectedApp.strengths.length > 0 && (
                  <div className="bg-green-50 rounded-xl p-4 border border-green-100">
                    <h4 className="text-sm font-semibold text-green-700 flex items-center gap-2 mb-2">
                      <ThumbsUp className="h-4 w-4" />
                      Strengths
                    </h4>
                    <ul className="space-y-1">
                      {selectedApp.strengths.map((strength, index) => (
                        <li key={index} className="text-sm text-green-700 flex items-start gap-2">
                          <span className="text-green-400">•</span>
                          {strength}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedApp.gaps && selectedApp.gaps.length > 0 && (
                  <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                    <h4 className="text-sm font-semibold text-red-700 flex items-center gap-2 mb-2">
                      <ThumbsDown className="h-4 w-4" />
                      Gaps / Improvements
                    </h4>
                    <ul className="space-y-1">
                      {selectedApp.gaps.map((gap, index) => (
                        <li key={index} className="text-sm text-red-700 flex items-start gap-2">
                          <span className="text-red-400">•</span>
                          {gap}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Candidate Info */}
              <div className="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Email</label>
                  <p className="text-gray-900">{selectedApp.candidates?.email || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</label>
                  <p className="text-gray-900">{selectedApp.candidates?.phone || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Location</label>
                  <p className="text-gray-900">{selectedApp.candidates?.city}, {selectedApp.candidates?.state}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Applied</label>
                  <p className="text-gray-900">{formatDate(selectedApp.created_at)}</p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Status:</span>
                <select
                  value={selectedApp.status}
                  onChange={(e) => handleUpdateStatus(selectedApp.id, e.target.value)}
                  className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-white text-gray-700 focus:ring-1 focus:ring-[#2563eb] focus:border-transparent"
                >
                  <option value="review">Review</option>
                  <option value="shortlisted">Shortlist</option>
                  <option value="rejected">Reject</option>
                  <option value="placed">Place</option>
                </select>
              </div>
              <Button variant="outline" onClick={() => setShowDetailModal(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
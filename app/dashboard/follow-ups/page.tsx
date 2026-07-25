'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import {
  Bell,
  Users,
  Briefcase,
  Search,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle,
  Send,
  Mail,
  MessageCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface FollowUp {
  id: number
  candidate_id: number
  application_id: number
  followup_step: number
  last_sent_at: string
  status: string
}

interface Candidate {
  id: number
  full_name: string
  email: string
  phone: string
}

interface Application {
  id: number
  status: string
  job_id: number
}

interface Job {
  id: number
  job_title: string
  company_name: string
}

export default function FollowUpsPage() {
  const { user } = useAuth()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [followups, setFollowups] = useState<FollowUp[]>([])
  const [filteredFollowups, setFilteredFollowups] = useState<FollowUp[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalFollowups, setTotalFollowups] = useState(0)
  const [showSendModal, setShowSendModal] = useState(false)
  const [selectedFollowup, setSelectedFollowup] = useState<FollowUp | null>(null)
  const [candidatesMap, setCandidatesMap] = useState<Record<number, Candidate>>({})
  const [applicationsMap, setApplicationsMap] = useState<Record<number, Application>>({})
  const [jobsMap, setJobsMap] = useState<Record<number, Job>>({})
  const [error, setError] = useState<string | null>(null)
  const itemsPerPage = 10

  useEffect(() => {
    fetchFollowups()
  }, [currentPage, statusFilter])

  useEffect(() => {
    filterFollowups()
  }, [searchTerm, followups])

  const fetchFollowups = async () => {
    try {
      setLoading(true)
      setError(null)

      // 1. Get all followups - order by id instead of created_at
      let query = supabase
        .from('candidate_followups')
        .select('*', { count: 'exact' })

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter)
      }

      const from = (currentPage - 1) * itemsPerPage
      const to = from + itemsPerPage - 1

      const { data: followupData, count, error: followupError } = await query
        .order('id', { ascending: false })
        .range(from, to)

      if (followupError) {
        console.error('Followup query error:', followupError)
        setError(`Failed to fetch followups: ${followupError.message}`)
        setLoading(false)
        return
      }

      console.log('Followups found:', followupData?.length || 0)
      setFollowups(followupData || [])
      setTotalFollowups(count || 0)

      if (!followupData || followupData.length === 0) {
        setLoading(false)
        return
      }

      // 2. Get all unique candidate IDs
      const candidateIds = [...new Set(followupData.map(f => f.candidate_id).filter(Boolean))]
      
      // 3. Get all unique application IDs
      const applicationIds = [...new Set(followupData.map(f => f.application_id).filter(Boolean))]

      // 4. Fetch all candidates
      const candidatesMap: Record<number, Candidate> = {}
      if (candidateIds.length > 0) {
        const { data: candidatesData, error: candidateError } = await supabase
          .from('candidates')
          .select('id, full_name, email, phone')
          .in('id', candidateIds)
        
        if (!candidateError && candidatesData) {
          candidatesData.forEach((c: any) => {
            candidatesMap[c.id] = c
          })
        }
      }
      setCandidatesMap(candidatesMap)

      // 5. Fetch all applications
      const applicationsMap: Record<number, Application> = {}
      const jobIds: number[] = []
      if (applicationIds.length > 0) {
        const { data: applicationsData, error: appError } = await supabase
          .from('applications')
          .select('id, status, job_id')
          .in('id', applicationIds)
        
        if (!appError && applicationsData) {
          applicationsData.forEach((a: any) => {
            applicationsMap[a.id] = a
            if (a.job_id) jobIds.push(a.job_id)
          })
        }
      }
      setApplicationsMap(applicationsMap)

      // 6. Fetch all jobs
      const jobsMap: Record<number, Job> = {}
      if (jobIds.length > 0) {
        const { data: jobsData, error: jobError } = await supabase
          .from('jobs')
          .select('id, job_title, company_name')
          .in('id', jobIds)
        
        if (!jobError && jobsData) {
          jobsData.forEach((j: any) => {
            jobsMap[j.id] = j
          })
        }
      }
      setJobsMap(jobsMap)

    } catch (err: any) {
      console.error('Error in fetchFollowups:', err)
      setError(`Unexpected error: ${err.message || 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  const filterFollowups = () => {
    if (!searchTerm.trim()) {
      setFilteredFollowups(followups)
      return
    }

    const search = searchTerm.toLowerCase().trim()
    const filtered = followups.filter((f) => {
      const candidate = candidatesMap[f.candidate_id]
      const application = applicationsMap[f.application_id]
      const job = application?.job_id ? jobsMap[application.job_id] : null
      
      return (
        candidate?.full_name?.toLowerCase().includes(search) ||
        candidate?.email?.toLowerCase().includes(search) ||
        job?.job_title?.toLowerCase().includes(search) ||
        job?.company_name?.toLowerCase().includes(search)
      )
    })
    setFilteredFollowups(filtered)
  }

  const getFollowupData = (followup: FollowUp) => {
    const candidate = candidatesMap[followup.candidate_id]
    const application = applicationsMap[followup.application_id]
    const job = application?.job_id ? jobsMap[application.job_id] : null
    
    return {
      candidate_name: candidate?.full_name || 'Unknown Candidate',
      candidate_email: candidate?.email || '',
      candidate_phone: candidate?.phone || '',
      job_title: job?.job_title || 'N/A',
      company_name: job?.company_name || 'N/A',
      application_status: application?.status || 'N/A',
    }
  }

  const handleSendFollowUp = async (id: number) => {
    try {
      const { error } = await supabase
        .from('candidate_followups')
        .update({ 
          status: 'sent',
          last_sent_at: new Date().toISOString()
        })
        .eq('id', id)

      if (error) throw error

      setFollowups(followups.map(f => 
        f.id === id ? { 
          ...f, 
          status: 'sent', 
          last_sent_at: new Date().toISOString() 
        } : f
      ))
      setFilteredFollowups(filteredFollowups.map(f => 
        f.id === id ? { 
          ...f, 
          status: 'sent', 
          last_sent_at: new Date().toISOString() 
        } : f
      ))

      alert('Follow-up sent successfully!')
    } catch (error) {
      console.error('Error sending follow-up:', error)
      alert('Failed to send follow-up. Please try again.')
    }
  }

  const handleViewFollowup = (followup: FollowUp) => {
    setSelectedFollowup(followup)
    setShowSendModal(true)
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'sent': return 'bg-green-100 text-green-700 border-green-200'
      case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      default: return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'sent': return CheckCircle
      case 'pending': return Clock
      default: return Clock
    }
  }

  const formatDate = (date: string) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const totalPages = Math.ceil(totalFollowups / itemsPerPage)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2563eb] border-t-transparent"></div>
          <p className="text-sm text-gray-500">Loading follow-ups...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <h3 className="text-red-700 font-semibold mb-2">Error Loading Follow-ups</h3>
        <p className="text-red-600 text-sm">{error}</p>
        <Button 
          className="mt-4"
          onClick={() => fetchFollowups()}
        >
          Retry
        </Button>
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
            Follow-ups
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {totalFollowups} follow-up{totalFollowups !== 1 ? 's' : ''} found
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1.5 rounded-lg">
            📧 Automated Follow-ups
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by candidate name, email, job title..."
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
            <option value="pending">Pending</option>
            <option value="sent">Sent</option>
          </select>
          <Button variant="outline" className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
        </div>
      </div>

      {/* Follow-ups Grid */}
      {filteredFollowups.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Bell className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No follow-ups found</h3>
          <p className="text-gray-500">
            {searchTerm || statusFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Follow-ups will appear here when candidates apply'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFollowups.map((followup) => {
            const StatusIcon = getStatusIcon(followup.status)
            const statusColor = getStatusColor(followup.status)
            const data = getFollowupData(followup)

            return (
              <div
                key={followup.id}
                className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow duration-200"
              >
                {/* Candidate Info */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] flex items-center justify-center flex-shrink-0">
                      <span className="text-white font-semibold text-sm">
                        {data.candidate_name?.charAt(0).toUpperCase() || '?'}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">
                        {data.candidate_name}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {data.candidate_email || 'No email'}
                      </p>
                    </div>
                  </div>
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${statusColor}`}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {followup.status?.charAt(0).toUpperCase() + followup.status?.slice(1) || 'Pending'}
                  </span>
                </div>

                {/* Job Info */}
                <div className="mt-3 space-y-1.5 text-sm text-gray-600">
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-gray-400" />
                    <span>{data.job_title}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-gray-400" />
                    <span>{data.company_name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-gray-400" />
                    <span>Step {followup.followup_step || 1} of 5</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-gray-400" />
                    <span>
                      {followup.last_sent_at 
                        ? `Last sent ${formatDate(followup.last_sent_at)}`
                        : 'Never sent'
                      }
                    </span>
                  </div>
                </div>

                {/* Application Status */}
                <div className="mt-2 text-xs text-gray-400">
                  Application Status: {data.application_status}
                </div>

                {/* Action Buttons */}
                <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs gap-1"
                    onClick={() => handleViewFollowup(followup)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                  {followup.status !== 'sent' && (
                    <Button
                      size="sm"
                      className="flex-1 h-8 text-xs gap-1 bg-[#2563eb] hover:bg-[#1d4ed8]"
                      onClick={() => handleSendFollowUp(followup.id)}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </Button>
                  )}
                  {followup.status === 'sent' && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-8 text-xs gap-1 text-green-600 border-green-200"
                      disabled
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      Sent
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Showing {((currentPage - 1) * itemsPerPage) + 1} -{' '}
            {Math.min(currentPage * itemsPerPage, totalFollowups)} of {totalFollowups} follow-ups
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

      {/* View/Send Modal */}
      {showSendModal && selectedFollowup && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-[#2563eb]" />
                  Follow-up Details
                </h3>
                <button
                  onClick={() => setShowSendModal(false)}
                  className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <span className="text-gray-500">✕</span>
                </button>
              </div>

              <div className="space-y-3">
                {(() => {
                  const data = getFollowupData(selectedFollowup)
                  return (
                    <>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] flex items-center justify-center flex-shrink-0">
                          <span className="text-white font-semibold text-sm">
                            {data.candidate_name?.charAt(0).toUpperCase() || '?'}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{data.candidate_name}</p>
                          <p className="text-sm text-gray-500">{data.candidate_email || 'No email'}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <label className="text-xs text-gray-500">Job</label>
                          <p className="font-medium text-gray-900">{data.job_title}</p>
                        </div>
                        <div>
                          <label className="text-xs text-gray-500">Company</label>
                          <p className="font-medium text-gray-900">{data.company_name}</p>
                        </div>
                        <div>
                          <label className="text-xs text-gray-500">Step</label>
                          <p className="font-medium text-gray-900">{selectedFollowup.followup_step || 1} of 5</p>
                        </div>
                        <div>
                          <label className="text-xs text-gray-500">Status</label>
                          <p className={`font-medium ${selectedFollowup.status === 'sent' ? 'text-green-600' : 'text-yellow-600'}`}>
                            {selectedFollowup.status?.toUpperCase() || 'PENDING'}
                          </p>
                        </div>
                      </div>

                      {selectedFollowup.last_sent_at && (
                        <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                          <p className="text-sm text-green-700 flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" />
                            Last sent: {formatDate(selectedFollowup.last_sent_at)}
                          </p>
                        </div>
                      )}

                      {selectedFollowup.status !== 'sent' && (
                        <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-100">
                          <p className="text-sm text-yellow-700 flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            This follow-up is pending
                          </p>
                        </div>
                      )}
                    </>
                  )
                })()}
              </div>

              <div className="mt-6 flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowSendModal(false)}
                >
                  Close
                </Button>
                {selectedFollowup.status !== 'sent' && (
                  <Button
                    className="flex-1 bg-[#2563eb] hover:bg-[#1d4ed8]"
                    onClick={() => {
                      handleSendFollowUp(selectedFollowup.id)
                      setShowSendModal(false)
                    }}
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Send Now
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
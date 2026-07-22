'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import {
  Calendar,
  Users,
  Briefcase,
  Search,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  Video,
  CalendarDays,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface Interview {
  id: number
  candidate_id: number
  application_id: number
  interview_date: string
  meeting_link: string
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

export default function InterviewsPage() {
  const { user } = useAuth()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [filteredInterviews, setFilteredInterviews] = useState<Interview[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalInterviews, setTotalInterviews] = useState(0)
  const [candidatesMap, setCandidatesMap] = useState<Record<number, Candidate>>({})
  const [applicationsMap, setApplicationsMap] = useState<Record<number, Application>>({})
  const [jobsMap, setJobsMap] = useState<Record<number, Job>>({})
  const itemsPerPage = 10

  useEffect(() => {
    fetchInterviews()
  }, [currentPage, statusFilter])

  useEffect(() => {
    filterInterviews()
  }, [searchTerm, interviews])

  const fetchInterviews = async () => {
    try {
      setLoading(true)

      let query = supabase
        .from('interviews')
        .select('*', { count: 'exact' })

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter)
      }

      const from = (currentPage - 1) * itemsPerPage
      const to = from + itemsPerPage - 1

      const { data: interviewData, count, error } = await query
        .order('interview_date', { ascending: true })
        .range(from, to)

      if (error) throw error

      setInterviews(interviewData || [])
      setTotalInterviews(count || 0)

      if (!interviewData || interviewData.length === 0) {
        setLoading(false)
        return
      }

      // Get candidate IDs
      const candidateIds = [...new Set(interviewData.map(f => f.candidate_id).filter(Boolean))]
      
      // Get application IDs
      const applicationIds = [...new Set(interviewData.map(f => f.application_id).filter(Boolean))]

      // Fetch candidates
      const candidatesMap: Record<number, Candidate> = {}
      if (candidateIds.length > 0) {
        const { data: candidatesData } = await supabase
          .from('candidates')
          .select('id, full_name, email, phone')
          .in('id', candidateIds)
        
        candidatesData?.forEach((c: any) => {
          candidatesMap[c.id] = c
        })
      }
      setCandidatesMap(candidatesMap)

      // Fetch applications
      const applicationsMap: Record<number, Application> = {}
      const jobIds: number[] = []
      if (applicationIds.length > 0) {
        const { data: applicationsData } = await supabase
          .from('applications')
          .select('id, status, job_id')
          .in('id', applicationIds)
        
        applicationsData?.forEach((a: any) => {
          applicationsMap[a.id] = a
          if (a.job_id) jobIds.push(a.job_id)
        })
      }
      setApplicationsMap(applicationsMap)

      // Fetch jobs
      const jobsMap: Record<number, Job> = {}
      if (jobIds.length > 0) {
        const { data: jobsData } = await supabase
          .from('jobs')
          .select('id, job_title, company_name')
          .in('id', jobIds)
        
        jobsData?.forEach((j: any) => {
          jobsMap[j.id] = j
        })
      }
      setJobsMap(jobsMap)

    } catch (error) {
      console.error('Error fetching interviews:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterInterviews = () => {
    if (!searchTerm.trim()) {
      setFilteredInterviews(interviews)
      return
    }

    const search = searchTerm.toLowerCase().trim()
    const filtered = interviews.filter((f) => {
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
    setFilteredInterviews(filtered)
  }

  const getInterviewData = (interview: Interview) => {
    const candidate = candidatesMap[interview.candidate_id]
    const application = applicationsMap[interview.application_id]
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

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'scheduled': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'completed': return 'bg-green-100 text-green-700 border-green-200'
      case 'cancelled': return 'bg-red-100 text-red-700 border-red-200'
      default: return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'scheduled': return Clock
      case 'completed': return CheckCircle
      case 'cancelled': return XCircle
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

  const formatTime = (date: string) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const totalPages = Math.ceil(totalInterviews / itemsPerPage)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2563eb] border-t-transparent"></div>
          <p className="text-sm text-gray-500">Loading interviews...</p>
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
            <Calendar className="h-6 w-6 text-[#2563eb]" />
            Interviews
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {totalInterviews} interview{totalInterviews !== 1 ? 's' : ''} found
          </p>
        </div>
        <Button className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Schedule Interview
        </Button>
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
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Button variant="outline" className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
        </div>
      </div>

      {/* Interviews Grid */}
      {filteredInterviews.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No interviews found</h3>
          <p className="text-gray-500">
            {searchTerm || statusFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Interviews will appear here when scheduled'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredInterviews.map((interview) => {
            const StatusIcon = getStatusIcon(interview.status)
            const statusColor = getStatusColor(interview.status)
            const data = getInterviewData(interview)

            return (
              <div
                key={interview.id}
                className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow duration-200"
              >
                {/* Header */}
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
                    {interview.status?.charAt(0).toUpperCase() + interview.status?.slice(1) || 'Pending'}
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
                    <CalendarDays className="h-3.5 w-3.5 text-gray-400" />
                    <span>{formatDate(interview.interview_date)} at {formatTime(interview.interview_date)}</span>
                  </div>
                  {interview.meeting_link && (
                    <div className="flex items-center gap-1.5">
                      <Video className="h-3.5 w-3.5 text-gray-400" />
                      <a 
                        href={interview.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#2563eb] hover:underline text-xs"
                      >
                        Join Meeting
                      </a>
                    </div>
                  )}
                </div>

                {/* Application Status */}
                <div className="mt-2 text-xs text-gray-400">
                  Application: {data.application_status}
                </div>

                {/* Action Buttons */}
                <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs gap-1"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs gap-1"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Reschedule
                  </Button>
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
            {Math.min(currentPage * itemsPerPage, totalInterviews)} of {totalInterviews} interviews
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
    </div>
  )
}
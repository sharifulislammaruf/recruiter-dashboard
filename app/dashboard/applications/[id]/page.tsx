import { createClient } from '@/lib/supabase/client'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Sparkles, CheckCircle, Clock, XCircle, UserCheck, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export const dynamic = 'force-dynamic'

interface Application {
  id: number
  candidate_id: number
  job_id: number
  ai_score: number
  status: string
  created_at: string
  candidates?: {
    full_name: string
    email: string
    phone: string
    city: string
    state: string
  }
  jobs?: {
    job_title: string
    company_name: string
  }
}

async function getApplication(id: string): Promise<Application | null> {
  const supabase = createClient()
  
  const numericId = parseInt(id)
  if (isNaN(numericId)) {
    return null
  }
  
  const { data, error } = await supabase
    .from('applications')
    .select(`
      *,
      candidates!inner (full_name, email, phone, city, state),
      jobs!inner (job_title, company_name)
    `)
    .eq('id', numericId)
    .single()

  if (error) {
    return null
  }

  return data
}

export default async function ApplicationDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const { id } = await params
  
  const application = await getApplication(id)

  if (!application) {
    notFound()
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

  const StatusIcon = getStatusIcon(application.status)

  return (
    <div className="space-y-6">
      <Link href="/dashboard/applications">
        <Button variant="outline" className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Applications
        </Button>
      </Link>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{application.jobs?.job_title}</h1>
            <p className="text-gray-500">{application.jobs?.company_name}</p>
          </div>
          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(application.status)}`}>
            <StatusIcon className="h-4 w-4" />
            {application.status?.charAt(0).toUpperCase() + application.status?.slice(1)}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Candidate Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Name</label>
            <p className="text-gray-900 font-medium">{application.candidates?.full_name}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Email</label>
            <p className="text-gray-900">{application.candidates?.email}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</label>
            <p className="text-gray-900">{application.candidates?.phone || 'N/A'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Location</label>
            <p className="text-gray-900">{application.candidates?.city}, {application.candidates?.state}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Applied Date</label>
            <p className="text-gray-900">{formatDate(application.created_at)}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">AI Score</label>
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${getScoreColor(application.ai_score || 0)}`}>
              <Sparkles className="h-3 w-3" />
              {application.ai_score || 0}%
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
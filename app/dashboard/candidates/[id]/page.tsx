import { createClient } from '@/lib/supabase/client'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Mail, Phone, MapPin, Briefcase, Award, FileText, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export const dynamic = 'force-dynamic'

interface Candidate {
  id: number
  full_name: string
  email: string
  phone: string
  city: string
  state: string
  years_experience: number
  license_type: string
  specialty: string
  desired_employment_type: string
  skills: string[]
  status: string
  created_at: string
  summary: string
  resume_text: string
  resume_path: string
}

async function getCandidate(id: string): Promise<Candidate | null> {
  const supabase = createClient()
  
  const numericId = parseInt(id)
  if (isNaN(numericId)) {
    return null
  }
  
  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('id', numericId)
    .single()

  if (error) {
    return null
  }

  return data
}

export default async function CandidateDetailPage({
  params,
}: {
  params: { id: string }
}) {
  // In Next.js 16, params is a Promise
  const { id } = await params
  
  const candidate = await getCandidate(id)

  if (!candidate) {
    notFound()
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-700 border-green-200'
      case 'inactive': return 'bg-gray-100 text-gray-700 border-gray-200'
      case 'placed': return 'bg-blue-100 text-blue-700 border-blue-200'
      default: return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <div className="space-y-6">
      <Link href="/dashboard/candidates">
        <Button variant="outline" className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Candidates
        </Button>
      </Link>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] flex items-center justify-center">
              <span className="text-2xl font-bold text-white">
                {candidate.full_name?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{candidate.full_name}</h1>
              <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(candidate.status)}`}>
                {candidate.status || 'Active'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Email</label>
            <p className="text-gray-900">{candidate.email}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</label>
            <p className="text-gray-900">{candidate.phone || 'N/A'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Location</label>
            <p className="text-gray-900">{candidate.city}, {candidate.state}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Experience</label>
            <p className="text-gray-900">{candidate.years_experience || 0} years</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Specialty</label>
            <p className="text-gray-900">{candidate.specialty || 'N/A'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">License</label>
            <p className="text-gray-900">{candidate.license_type || 'N/A'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Employment Type</label>
            <p className="text-gray-900">{candidate.desired_employment_type || 'N/A'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Added</label>
            <p className="text-gray-900">{formatDate(candidate.created_at)}</p>
          </div>
        </div>

        {candidate.skills && candidate.skills.length > 0 && (
          <div className="mt-4">
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Skills</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {candidate.skills.map((skill, index) => (
                <span key={index} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {candidate.resume_path && (
          <div className="mt-4">
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Resume</label>
            <div className="mt-1">
              <a
                href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/candidate-resumes/${candidate.resume_path}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-[#2563eb] hover:underline"
              >
                <FileText className="h-4 w-4" />
                View Resume
              </a>
            </div>
          </div>
        )}

        {candidate.summary && (
          <div className="mt-4">
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Summary</label>
            <p className="text-gray-700 text-sm mt-1">{candidate.summary}</p>
          </div>
        )}
      </div>
    </div>
  )
}
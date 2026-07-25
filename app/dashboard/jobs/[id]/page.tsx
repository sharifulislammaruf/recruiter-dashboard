'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'
import { ArrowLeft, Briefcase, MapPin, Building2, Clock } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface Job {
  id: number
  job_title: string
  company_name: string
  department: string
  city: string
  state: string
  employment_type: string
  shift_type: string
  experience_required: number
  license_required: string
  specialty: string
  open_positions: number
  salary_min: number
  salary_max: number
  required_skills: string[]
  job_description: string
  status: string
  created_at: string
}

export default function JobDetailPage() {
  const params = useParams()
  const { user } = useAuth()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [job, setJob] = useState<Job | null>(null)

  useEffect(() => {
    if (params?.id) {
      fetchJob()
    }
  }, [params?.id])

  const fetchJob = async () => {
    try {
      setLoading(true)

      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', params.id)
        .single()

      if (error) throw error

      setJob(data)
    } catch (error) {
      console.error('Error fetching job:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatSalary = (min: number, max: number) => {
    if (!min && !max) return 'N/A'
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
    if (min && max) return `${formatter.format(min)} - ${formatter.format(max)}`
    if (min) return `${formatter.format(min)}+`
    return `Up to ${formatter.format(max)}`
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2563eb] border-t-transparent"></div>
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    )
  }

  if (!job) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
        <Briefcase className="h-12 w-12 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Job Not Found</h3>
        <p className="text-gray-500">The job you're looking for doesn't exist.</p>
        <Link href="/dashboard/jobs">
          <Button className="mt-4">Back to Jobs</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link href="/dashboard/jobs">
        <Button variant="outline" className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Jobs
        </Button>
      </Link>

      {/* Job Details */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{job.job_title}</h1>
            <p className="text-gray-500">{job.company_name}</p>
          </div>
          <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium border ${
            job.status === 'open' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-gray-100 text-gray-700 border-gray-200'
          }`}>
            {job.status}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Location</label>
            <p className="text-gray-900">{job.city}, {job.state}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Department</label>
            <p className="text-gray-900">{job.department || 'N/A'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Employment Type</label>
            <p className="text-gray-900">{job.employment_type}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Shift</label>
            <p className="text-gray-900">{job.shift_type}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Salary</label>
            <p className="text-gray-900">{formatSalary(job.salary_min, job.salary_max)}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Experience Required</label>
            <p className="text-gray-900">{job.experience_required || 0} years</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Open Positions</label>
            <p className="text-gray-900">{job.open_positions || 1}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Posted</label>
            <p className="text-gray-900">{formatDate(job.created_at)}</p>
          </div>
        </div>

        {job.required_skills && job.required_skills.length > 0 && (
          <div className="mt-4">
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Required Skills</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {job.required_skills.map((skill, index) => (
                <span key={index} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {job.job_description && (
          <div className="mt-4">
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Description</label>
            <p className="text-gray-700 text-sm mt-1 whitespace-pre-wrap">{job.job_description}</p>
          </div>
        )}
      </div>
    </div>
  )
}
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'
import {
  Users,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Search,
  Filter,
  Plus,
  Eye,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  User,
  Award,
  Clock,
  X,
  AlertTriangle,
  Loader2,
  FileText, // 👈 ADDED
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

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
  resume_path: string // 👈 ADDED
}

export default function CandidatesPage() {
  const { user } = useAuth()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [filteredCandidates, setFilteredCandidates] = useState<Candidate[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCandidates, setTotalCandidates] = useState(0)
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [candidateToDelete, setCandidateToDelete] = useState<Candidate | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [candidateToEdit, setCandidateToEdit] = useState<Candidate | null>(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const itemsPerPage = 10

  useEffect(() => {
    fetchCandidates()
  }, [currentPage, statusFilter])

  useEffect(() => {
    filterCandidates()
  }, [searchTerm, candidates])

  const fetchCandidates = async () => {
    try {
      setLoading(true)

      let query = supabase
        .from('candidates')
        .select('*', { count: 'exact' })

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter)
      }

      const from = (currentPage - 1) * itemsPerPage
      const to = from + itemsPerPage - 1

      const { data, count, error } = await query
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) throw error

      setCandidates(data || [])
      setTotalCandidates(count || 0)
    } catch (error) {
      console.error('Error fetching candidates:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterCandidates = () => {
    if (!searchTerm.trim()) {
      setFilteredCandidates(candidates)
      return
    }

    const search = searchTerm.toLowerCase().trim()
    const filtered = candidates.filter((candidate) =>
      candidate.full_name.toLowerCase().includes(search) ||
      candidate.email.toLowerCase().includes(search) ||
      candidate.city.toLowerCase().includes(search) ||
      candidate.specialty?.toLowerCase().includes(search) ||
      candidate.skills?.some(skill => skill.toLowerCase().includes(search))
    )
    setFilteredCandidates(filtered)
  }

  // 👈 ADDED: View CV function
const handleViewCV = (candidate: Candidate) => {
  if (candidate.resume_path) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    // Remove "candidate-resumes/" from the path if it's already included
    const cleanPath = candidate.resume_path.replace('candidate-resumes/', '')
    const fileUrl = `${supabaseUrl}/storage/v1/object/public/candidate-resumes/${cleanPath}`
    window.open(fileUrl, '_blank')
  } else {
    alert('No CV uploaded for this candidate')
  }
}

  const handleDelete = async () => {
    if (!candidateToDelete) return

    setIsDeleting(true)
    try {
      const { error } = await supabase
        .from('candidates')
        .delete()
        .eq('id', candidateToDelete.id)

      if (error) throw error

      setCandidates(candidates.filter(c => c.id !== candidateToDelete.id))
      setFilteredCandidates(filteredCandidates.filter(c => c.id !== candidateToDelete.id))
      setTotalCandidates(totalCandidates - 1)
      
      setSuccessMessage(`${candidateToDelete.full_name} deleted successfully!`)
      setTimeout(() => setSuccessMessage(''), 3000)
      
      setShowDeleteModal(false)
      setCandidateToDelete(null)
    } catch (error) {
      console.error('Error deleting candidate:', error)
      setErrorMessage('Failed to delete candidate. Please try again.')
      setTimeout(() => setErrorMessage(''), 3000)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleViewCandidate = (candidate: Candidate) => {
    setSelectedCandidate(candidate)
    setShowDetailModal(true)
  }

  const handleEditCandidate = (candidate: Candidate) => {
    setCandidateToEdit(candidate)
    setShowEditModal(true)
  }

  const openDeleteModal = (candidate: Candidate) => {
    setCandidateToDelete(candidate)
    setShowDeleteModal(true)
  }

  const closeDeleteModal = () => {
    setShowDeleteModal(false)
    setCandidateToDelete(null)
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

  const totalPages = Math.ceil(totalCandidates / itemsPerPage)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2563eb] border-t-transparent"></div>
          <p className="text-sm text-gray-500">Loading candidates...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Success/Error Messages */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
          ✅ {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          ❌ {errorMessage}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Candidates</h2>
          <p className="text-sm text-gray-500 mt-1">
            {totalCandidates} candidate{totalCandidates !== 1 ? 's' : ''} found
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg flex items-center gap-1">
  <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
  Auto-synced Candidates
</span>
<Button className="flex items-center gap-2" variant="outline">
  <Plus className="h-4 w-4" />
  Add Candidate
</Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search candidates by name, email, skills, specialty..."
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
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="placed">Placed</option>
          </select>
          <Button variant="outline" className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
        </div>
      </div>

      {/* Candidates Grid */}
      {filteredCandidates.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No candidates found</h3>
          <p className="text-gray-500">
            {searchTerm || statusFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Candidates will appear here once they apply through Tally Forms'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCandidates.map((candidate) => (
            <div
              key={candidate.id}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow duration-200 group"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-semibold text-lg">
                      {candidate.full_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">
                      {candidate.full_name}
                    </h3>
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(candidate.status)}`}>
                      {candidate.status || 'Active'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-sm text-gray-600">
                <div className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-gray-400" />
                  <span className="truncate">{candidate.email}</span>
                </div>
                {candidate.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-gray-400" />
                    <span>{candidate.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-gray-400" />
                  <span>{candidate.city}, {candidate.state}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5 text-gray-400" />
                  <span>{candidate.years_experience || 0} years • {candidate.specialty || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-gray-400" />
                  <span>{candidate.license_type || 'No license'}</span>
                </div>
              </div>

              {candidate.skills && candidate.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {candidate.skills.slice(0, 3).map((skill, index) => (
                    <span
                      key={index}
                      className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md text-xs"
                    >
                      {skill}
                    </span>
                  ))}
                  {candidate.skills.length > 3 && (
                    <span className="px-2 py-0.5 bg-gray-50 text-gray-600 rounded-md text-xs">
                      +{candidate.skills.length - 3} more
                    </span>
                  )}
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Added {formatDate(candidate.created_at)}
                </span>
                <span>{candidate.desired_employment_type || 'N/A'}</span>
              </div>

              {/* Action Buttons - Bottom of card */}
              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-8 text-xs gap-1"
                  onClick={() => handleViewCandidate(candidate)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  View
                </Button>
                {/* 👈 ADDED: CV Button */}
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-8 text-xs gap-1"
                  onClick={() => handleViewCV(candidate)}
                >
                  <FileText className="h-3.5 w-3.5" />
                  CV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-8 text-xs gap-1"
                  onClick={() => handleEditCandidate(candidate)}
                >
                  <Edit className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-8 text-xs gap-1 text-red-500 hover:text-red-600 hover:bg-red-50 border-red-200"
                  onClick={() => openDeleteModal(candidate)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Showing {((currentPage - 1) * itemsPerPage) + 1} -{' '}
            {Math.min(currentPage * itemsPerPage, totalCandidates)} of {totalCandidates} candidates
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

      {/* ===== DELETE CONFIRMATION MODAL ===== */}
      {showDeleteModal && candidateToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Delete Candidate</h3>
                  <p className="text-sm text-gray-500">This action cannot be undone</p>
                </div>
              </div>

              <p className="text-gray-600 mb-6">
                Are you sure you want to delete <span className="font-semibold text-gray-900">{candidateToDelete.full_name}</span>?
                All their data will be permanently removed.
              </p>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={closeDeleteModal}
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Deleting...
                    </>
                  ) : (
                    'Yes, Delete'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== EDIT MODAL ===== */}
      {showEditModal && candidateToEdit && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Edit Candidate</h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-gray-500 text-sm mb-4">
                Editing <span className="font-semibold text-gray-900">{candidateToEdit.full_name}</span>
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    defaultValue={candidateToEdit.full_name}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    defaultValue={candidateToEdit.email}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="text"
                    defaultValue={candidateToEdit.phone}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    defaultValue={candidateToEdit.status}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="placed">Placed</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-200 flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </Button>
                <Button>
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== VIEW DETAIL MODAL ===== */}
      {showDetailModal && selectedCandidate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] flex items-center justify-center">
                  <span className="text-white font-semibold text-lg">
                    {selectedCandidate.full_name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{selectedCandidate.full_name}</h2>
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(selectedCandidate.status)}`}>
                    {selectedCandidate.status || 'Active'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Email</label>
                  <p className="text-gray-900">{selectedCandidate.email}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</label>
                  <p className="text-gray-900">{selectedCandidate.phone || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Location</label>
                  <p className="text-gray-900">{selectedCandidate.city}, {selectedCandidate.state}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Experience</label>
                  <p className="text-gray-900">{selectedCandidate.years_experience || 0} years</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Specialty</label>
                  <p className="text-gray-900">{selectedCandidate.specialty || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">License</label>
                  <p className="text-gray-900">{selectedCandidate.license_type || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Employment Type</label>
                  <p className="text-gray-900">{selectedCandidate.desired_employment_type || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Added</label>
                  <p className="text-gray-900">{formatDate(selectedCandidate.created_at)}</p>
                </div>
              </div>

              {selectedCandidate.skills && selectedCandidate.skills.length > 0 && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Skills</label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {selectedCandidate.skills.map((skill, index) => (
                      <span key={index} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 👈 ADDED: Resume Section in Detail Modal */}
              {selectedCandidate.resume_path && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Resume</label>
                  <div className="mt-1">
                    <a
                      href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/candidate-resumes/${selectedCandidate.resume_path}`}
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

              {selectedCandidate.summary && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Summary</label>
                  <p className="text-gray-700 text-sm mt-1">{selectedCandidate.summary}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowDetailModal(false)}>
                Close
              </Button>
              <Button onClick={() => {
                setShowDetailModal(false)
                handleEditCandidate(selectedCandidate)
              }}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Candidate
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
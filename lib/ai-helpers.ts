// lib/ai-helpers.ts

interface MatchData {
  candidate_name: string
  job_title: string
  skills: string[]
  experience: number
  license_type: string
  specialty: string
  job_skills: string[]
  job_experience_required: number
  job_license_required: string
  job_specialty: string
  ai_score: number
}

export function generateMatchReason(data: MatchData): string {
  const reasons: string[] = []
  
  // Debug: Log what we're receiving
  console.log('Match Data:', {
    candidate: data.candidate_name,
    skills: data.skills,
    experience: data.experience,
    license: data.license_type,
    specialty: data.specialty,
    job_skills: data.job_skills,
    job_experience: data.job_experience_required,
    job_license: data.job_license_required,
    job_specialty: data.job_specialty,
    ai_score: data.ai_score
  })

  // 1. Skills match
  if (data.skills && data.skills.length > 0 && data.job_skills && data.job_skills.length > 0) {
    const matchedSkills = data.skills.filter(skill => 
      data.job_skills.some(js => 
        js.toLowerCase().includes(skill.toLowerCase()) ||
        skill.toLowerCase().includes(js.toLowerCase())
      )
    )
    if (matchedSkills.length > 0) {
      reasons.push(`Matches ${matchedSkills.length} key skill${matchedSkills.length > 1 ? 's' : ''} (${matchedSkills.slice(0, 3).join(', ')}${matchedSkills.length > 3 ? ` +${matchedSkills.length - 3} more` : ''})`)
    } else {
      // Check if there are skills to compare
      if (data.skills.length > 0 && data.job_skills.length > 0) {
        reasons.push(`Skills: ${data.skills.slice(0, 3).join(', ')}${data.skills.length > 3 ? ` +${data.skills.length - 3} more` : ''}`)
      } else {
        reasons.push('No skills data available for comparison')
      }
    }
  } else {
    if (!data.skills || data.skills.length === 0) {
      reasons.push('Candidate skills not provided')
    }
    if (!data.job_skills || data.job_skills.length === 0) {
      reasons.push('Job skills not provided')
    }
  }

  // 2. Experience match
  if (data.experience !== undefined && data.job_experience_required !== undefined) {
    if (data.experience >= data.job_experience_required) {
      if (data.experience > 0) {
        reasons.push(`${data.experience} years experience (${data.job_experience_required} years required)`)
      } else {
        reasons.push(`Experience: ${data.experience} years (meets requirement of ${data.job_experience_required} years)`)
      }
    } else if (data.experience > 0) {
      reasons.push(`${data.experience} years experience (needs ${data.job_experience_required - data.experience} more years)`)
    } else {
      reasons.push(`No experience data available`)
    }
  }

  // 3. License match
  if (data.license_type && data.job_license_required) {
    if (data.license_type.toLowerCase().includes(data.job_license_required.toLowerCase()) ||
        data.job_license_required.toLowerCase().includes(data.license_type.toLowerCase())) {
      reasons.push(`Has required license (${data.license_type})`)
    } else {
      reasons.push(`License: ${data.license_type} (needs ${data.job_license_required})`)
    }
  } else if (data.license_type && !data.job_license_required) {
    reasons.push(`License: ${data.license_type}`)
  } else if (!data.license_type && data.job_license_required) {
    reasons.push(`License required: ${data.job_license_required}`)
  }

  // 4. Specialty match
  if (data.specialty && data.job_specialty) {
    if (data.specialty.toLowerCase() === data.job_specialty.toLowerCase() ||
        data.specialty.toLowerCase().includes(data.job_specialty.toLowerCase()) ||
        data.job_specialty.toLowerCase().includes(data.specialty.toLowerCase())) {
      reasons.push(`Specialty matches (${data.specialty})`)
    } else {
      reasons.push(`Specialty: ${data.specialty} (job prefers ${data.job_specialty})`)
    }
  } else if (data.specialty && !data.job_specialty) {
    reasons.push(`Specialty: ${data.specialty}`)
  } else if (!data.specialty && data.job_specialty) {
    reasons.push(`Job prefers specialty: ${data.job_specialty}`)
  }

  // 5. Overall score with better context
  if (data.ai_score >= 85) {
    reasons.push('Strong overall match')
  } else if (data.ai_score >= 70) {
    reasons.push('Moderate match - potential fit')
  } else if (data.ai_score > 0) {
    reasons.push('Limited match - review required')
  }

  // If no reasons generated, create a more informative fallback
  if (reasons.length === 0) {
    if (data.ai_score >= 85) {
      return `AI analysis indicates ${data.candidate_name} is a strong match for ${data.job_title}.`
    } else if (data.ai_score >= 70) {
      return `${data.candidate_name} shows good potential for ${data.job_title} based on AI analysis.`
    } else if (data.ai_score > 0) {
      return `${data.candidate_name} has limited matching qualifications for ${data.job_title}.`
    }
    return `AI analysis in progress for ${data.candidate_name}`
  }

  return reasons.join('; ')
}
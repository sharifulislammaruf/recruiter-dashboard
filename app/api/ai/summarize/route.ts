import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { createServerClient } from '@/lib/supabase/server'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(req: NextRequest) {
  try {
    const { applicationId, candidateName, jobTitle, skills, experience, strengths, gaps } = await req.json()

    const prompt = `Summarize this candidate for a healthcare recruiter:
    
    Candidate: ${candidateName}
    Job: ${jobTitle}
    Skills: ${skills?.join(', ') || 'Not provided'}
    Experience: ${experience || 0} years
    Strengths: ${strengths?.join(', ') || 'None listed'}
    Gaps: ${gaps?.join(', ') || 'None listed'}
    
    Provide:
    1. Key Strengths (3 bullet points)
    2. Key Gaps (2 bullet points) - if none, say "No significant gaps identified"
    3. Overall Recommendation (Shortlist/Review/Reject)
    4. Interview Questions (3 questions to ask)
    
    Format as JSON with keys: strengths, gaps, recommendation, questions`

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a helpful AI assistant for healthcare recruiters. Always respond in valid JSON format.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
    })

    const result = JSON.parse(completion.choices[0].message.content || '{}')

    // Save to database
    if (applicationId) {
      try {
        const supabase = await createServerClient()
        const { error } = await supabase
          .from('applications')
          .update({ 
            ai_summary: result,
            ai_summary_generated_at: new Date().toISOString()
          })
          .eq('id', applicationId)

        if (error) {
          console.error('Error saving AI summary:', error.message)
        } else {
          console.log(`AI summary saved for application ${applicationId}`)
        }
      } catch (dbError) {
        console.error('Database error:', dbError)
        // Don't fail the request if saving fails - the summary is still generated
      }
    }

    return NextResponse.json({ success: true, data: result })

  } catch (error) {
    console.error('AI summary error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'AI service temporarily unavailable' 
      },
      { status: 500 }
    )
  }
}
import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(req: NextRequest) {
  try {
    const { query, action } = await req.json()

    let systemPrompt = `You are a helpful AI assistant for healthcare recruiters. 
    You help with:
    - Candidate search and evaluation
    - Job description creation
    - Application summarization
    - General healthcare recruitment questions
    
    Keep responses concise, actionable, and professional.`

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: query }
      ],
      temperature: 0.7,
    })

    const response = completion.choices[0].message.content

    return NextResponse.json({ 
      success: true, 
      response 
    })

  } catch (error) {
    console.error('AI query error:', error)
    return NextResponse.json(
      { error: 'AI service temporarily unavailable' },
      { status: 500 }
    )
  }
}
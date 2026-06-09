import { createClient } from '@/utils/supabase/server'
import { AIContextBuilder } from '@/ai/context-builder'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ exerciseId: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const exerciseName = searchParams.get('name')
  const { exerciseId } = await params

  if (!exerciseName) {
    return NextResponse.json({ error: 'Exercise name required' }, { status: 400 })
  }

  try {
    const recommendation = await AIContextBuilder.getRecommendation(
      user.id,
      exerciseId,
      exerciseName
    )
    return NextResponse.json(recommendation)
  } catch (error) {
    console.error('AI Recommendation Error:', error)
    return NextResponse.json({ error: 'Failed to generate recommendation' }, { status: 500 })
  }
}

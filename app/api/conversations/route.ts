import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { listConversations, createConversation } from '@/lib/db/conversations'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const conversations = await listConversations(userId)
  return NextResponse.json({ conversations })
}

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const title: string = (body?.title || 'New chat').toString().slice(0, 120)
  const conversation = await createConversation(userId, title)
  return NextResponse.json({ conversation })
}



import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { uploadFile } from '@/lib/api/cloudinary'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Validate Cloudinary config
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env as any
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET || /your_|Galaxy/i.test(CLOUDINARY_CLOUD_NAME)) {
      return NextResponse.json(
        {
          error:
            'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in .env and restart the dev server.',
        },
        { status: 500 }
      )
    }

    const body = await req.json()
    const files: Array<{ dataUrl: string; name: string; mimeType: string }> = body?.files || []
    if (!Array.isArray(files) || files.length === 0) {
      return NextResponse.json({ error: 'files required' }, { status: 400 })
    }

    const results = [] as Array<{
      url: string
      name: string
      mimeType: string
      bytes: number
      publicId: string
      type: 'image' | 'document'
    }>

    for (const file of files) {
      const uploaded = await uploadFile(file.dataUrl, 'chat-files', {
        resource_type: 'auto',
      })
      results.push({
        url: uploaded.secure_url,
        name: file.name,
        mimeType: file.mimeType,
        bytes: uploaded.bytes,
        publicId: uploaded.public_id,
        type: file.mimeType.startsWith('image/') ? 'image' : 'document',
      })
    }

    return NextResponse.json({ files: results })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}



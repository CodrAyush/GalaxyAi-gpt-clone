import mammoth from 'mammoth'

export async function fetchBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to fetch file: ${res.status}`)
  const arrayBuffer = await res.arrayBuffer()
  return Buffer.from(new Uint8Array(arrayBuffer))
}

export async function extractTextFromUrl(url: string, mimeType: string): Promise<string> {
  try {
    if (mimeType === 'text/plain') {
      const res = await fetch(url)
      return await res.text()
    }

    if (mimeType === 'application/pdf' || mimeType.endsWith('/pdf')) {
      const pdfParse = (await import('pdf-parse')).default
      const buf = await fetchBuffer(url)
      const data = await pdfParse(buf)
      return String(data.text || '')
    }

    if (
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      mimeType.endsWith('wordprocessingml.document') ||
      mimeType === 'application/msword'
    ) {
      const buf = await fetchBuffer(url)
      const result = await mammoth.extractRawText({ buffer: buf })
      return result.value || ''
    }

    // Fallback: try to fetch as text
    const res = await fetch(url)
    const txt = await res.text()
    return txt
  } catch (e) {
    return ''
  }
}

export function truncateForModel(text: string, maxChars = 15000): string {
  if (text.length <= maxChars) return text
  return text.slice(0, maxChars) + '\n\n[Content truncated]'
}



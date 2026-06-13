export function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []

  const sentences: string[] = []
  let current = ''

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i]
    current += char

    if (['。', '！', '？', '.', '!', '?'].includes(char)) {
      const nextChar = cleaned[i + 1]
      if (nextChar && !['。', '！', '？', '.', '!', '?', '"', '」', '”'].includes(nextChar)) {
        const trimmed = current.trim()
        if (trimmed) sentences.push(trimmed)
        current = ''
      }
    }

    if (['；', ';', '，', ',', '—'].includes(char) && current.length > 25) {
      const trimmed = current.trim()
      if (trimmed) sentences.push(trimmed)
      current = ''
    }
  }

  const trimmed = current.trim()
  if (trimmed) sentences.push(trimmed)

  return sentences
}

export function mergeShortSentences(sentences: string[], minLength: number = 12): string[] {
  if (sentences.length <= 1) return sentences

  const result: string[] = []
  let buffer = ''

  for (const s of sentences) {
    if (buffer) {
      buffer += s
      if (buffer.length >= minLength) {
        result.push(buffer)
        buffer = ''
      }
    } else if (s.length < minLength) {
      buffer = s
    } else {
      result.push(s)
    }
  }

  if (buffer) {
    if (result.length > 0) {
      result[result.length - 1] += buffer
    } else {
      result.push(buffer)
    }
  }

  return result
}

export function generateId(): string {
  return `shot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function exportToJSON(data: unknown): string {
  return JSON.stringify(data, null, 2)
}

export function downloadText(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

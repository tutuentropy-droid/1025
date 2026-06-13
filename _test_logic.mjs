// temporary test - inline copies of key logic
function splitSentences(text) {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []
  const sentences = []
  let current = ''
  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i]
    current += char
    if (['。', '！', '？', '.', '!', '?'].includes(char)) {
      const nextChar = cleaned[i + 1]
      if (nextChar && !['。', '！', '？', '.', '!', '?', '"', '」', '"'].includes(nextChar)) {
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

function mergeShortSentences(sentences, minLength = 12) {
  if (sentences.length <= 1) return sentences
  const result = []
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
    if (result.length > 0) result[result.length - 1] += buffer
    else result.push(buffer)
  }
  return result
}

const ACTION_KEYWORDS = ['跑','走','站','坐','拿','推','拉','打','拥抱','亲吻','转身','抬头','低头','看','凝视','哭','笑','颤抖','放下','举起','扔','摔','跑','冲','追','躲','开门','关门']

function parseTextToSegments(rawText) {
  const sentences = splitSentences(rawText)
  const merged = mergeShortSentences(sentences, 10)
  return merged.map((text) => ({
    text,
    hasAction: ACTION_KEYWORDS.some((kw) => text.includes(kw)),
    hasDescription: !ACTION_KEYWORDS.slice(0, 10).some((kw) => text.includes(kw)) && text.length > 15,
  }))
}

function splitIntoShots(segments) {
  const candidates = []
  let order = 1
  for (const segment of segments) {
    if (segment.text.length > 80 && segment.hasAction && segment.hasDescription) {
      const mid = Math.floor(segment.text.length / 2)
      let splitPoint = mid
      for (let i = mid; i < segment.text.length; i++) {
        if (['，', '。', '；', '、'].includes(segment.text[i])) {
          splitPoint = i + 1
          break
        }
      }
      const first = segment.text.slice(0, splitPoint).trim()
      const second = segment.text.slice(splitPoint).trim()
      if (first) candidates.push({ content: first, order: order++ })
      if (second) candidates.push({ content: second, order: order++ })
    } else {
      candidates.push({ content: segment.text, order: order++ })
    }
  }
  return candidates
}

const t = '深夜的街道下着大雨。女孩站在路灯下，手里攥着刚收到的信，眼泪混着雨水滑落。她抬头看着远处离去的车灯，嘴唇微微颤抖。最终，她把信紧紧抱在胸口，转身消失在雨幕中。'
const segs = parseTextToSegments(t)
const shots = splitIntoShots(segs)
console.log('Example1 segments:', segs.length, 'shots:', shots.length)
segs.forEach((s, i) => console.log(`  seg${i}: len=${s.text.length} action=${s.hasAction} desc=${s.hasDescription} | ${s.text.slice(0,30)}...`))

// long segment with 站
const longWithZhan = '女孩站在路灯下，手里攥着刚收到的信，眼泪混着雨水滑落。她抬头看着远处离去的车灯，嘴唇微微颤抖。最终，她把信紧紧抱在胸口，转身消失在雨幕中。'
const segs2 = parseTextToSegments(longWithZhan)
console.log('\nLong single sentence test:')
segs2.forEach((s, i) => console.log(`  seg${i}: len=${s.text.length} action=${s.hasAction} desc=${s.hasDescription}`))
console.log('  would split?', segs2.some(s => s.text.length > 80 && s.hasAction && s.hasDescription))

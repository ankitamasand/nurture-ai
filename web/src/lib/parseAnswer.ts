// Turns the coach's answer into the structure the answer card shows.
// The API normally sends `answer_parts` (structured output, validated on the server): use toParsed().
// parseAnswer() is the fallback for the markdown `answer`, used when the coach fell back to free text
// and for conversations saved before structured answers. The model isn't perfectly consistent there
// (bold or not, colon inside or outside), so it matches loosely.

import type { AnswerParts } from '../api/client'

export interface CitedPoint {
  text: string
  sourceIds: string[]
}

export interface ParsedAnswer {
  intro: string
  points: CitedPoint[]
  ideas: string[]
  limits: string
}

type Section = 'intro' | 'points' | 'ideas' | 'limits'

const HEADING = /^\s*(?:#+\s*)?\**\s*(what the sources suggest|things to try|other ideas to try|limits)\s*:?\s*\**\s*:?\s*(.*)$/i
const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/
const CITATION = /\[(S\d+)\]/g

function clean(text: string): string {
  return text
    .replace(CITATION, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function citationsIn(text: string): string[] {
  return [...new Set([...text.matchAll(CITATION)].map((m) => m[1]))]
}

export function parseAnswer(raw: string): ParsedAnswer {
  const text = raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim()
  const result: ParsedAnswer = { intro: '', points: [], ideas: [], limits: '' }
  const introLines: string[] = []
  let section: Section = 'intro'

  for (const line of text.split('\n')) {
    if (!line.trim()) continue

    const heading = line.match(HEADING)
    if (heading) {
      const name = heading[1].toLowerCase()
      section = name.startsWith('what') ? 'points' : name.startsWith('other') ? 'ideas' : 'limits'
      if (section === 'limits' && heading[2]) result.limits = clean(heading[2])
      continue
    }

    const bullet = line.match(BULLET)
    if (section === 'points' || (section === 'intro' && bullet && citationsIn(line).length)) {
      const body = bullet ? bullet[1] : line
      result.points.push({ text: clean(body), sourceIds: citationsIn(body) })
      section = 'points'
    } else if (section === 'ideas') {
      result.ideas.push(clean(bullet ? bullet[1] : line))
    } else if (section === 'limits') {
      result.limits = [result.limits, clean(line)].filter(Boolean).join(' ')
    } else {
      introLines.push(line)
    }
  }

  // Citations in the intro still count: show them as a point so nothing cited is lost
  const introRaw = introLines.join(' ')
  const introIds = citationsIn(introRaw)
  result.intro = clean(introRaw)
  if (introIds.length && result.points.length === 0) {
    result.points.push({ text: result.intro, sourceIds: introIds })
    result.intro = ''
  }
  return result
}

/** Structured answer from the API. The server has already dropped unknown source IDs. */
export function toParsed(parts: AnswerParts): ParsedAnswer {
  return {
    intro: parts.intro.trim(),
    points: parts.points.map((p) => ({ text: clean(p.text), sourceIds: p.source_ids })),
    ideas: parts.ideas.map(clean).filter(Boolean),
    limits: (parts.limits ?? '').trim(),
  }
}

const PUBLISHER_SHORT: [RegExp, string][] = [
  [/centers for disease|^cdc/i, 'CDC'],
  [/american academy of pediatrics|^aap|healthychildren/i, 'AAP'],
  [/unicef/i, 'UNICEF'],
  [/world health/i, 'WHO'],
]

export function shortPublisher(publisher: string): string {
  for (const [pattern, short] of PUBLISHER_SHORT) if (pattern.test(publisher)) return short
  return publisher.split(/\s+/)[0]
}

export function fullPublisher(publisher: string): string {
  const short = shortPublisher(publisher)
  if (short === 'CDC') return 'Centers for Disease Control and Prevention'
  if (short === 'AAP') return 'American Academy of Pediatrics'
  return publisher
}

/**
 * Retrieved chunks start with the contextual header added at ingestion ("Page title > Section").
 * Split it off so the source sheet can show the section and a clean quote.
 */
export function splitExcerpt(excerpt: string): { section?: string; text: string } {
  const [first, ...rest] = excerpt.trim().split('\n')
  if (rest.length && first.includes(' > ')) {
    return { section: first.split(' > ').slice(1).join(' > ').trim() || undefined, text: rest.join('\n').trim() }
  }
  return { text: excerpt.trim() }
}

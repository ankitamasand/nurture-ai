// Nurture's own articles, written in markdown under /content/articles (shared with the backend, which can
// ingest them once reviewed). Built from open guidance (CDC, NHS) and widely shared parenting practice,
// never modelled on a single publisher's article. Every article stays `status: draft` until someone
// qualified reviews it; the app shows that honestly.
//
// The parser below supports only the small markdown subset the articles use, and produces plain data
// that components render as React elements (no HTML strings, so nothing in a file can inject markup).

import type { TopicKey } from './content'

export interface SourceLink {
  pub: string
  title: string
  url: string
}

export type Block =
  | { type: 'h2' | 'h3' | 'p'; text: string }
  | { type: 'say'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'illo'; name: string; caption: string }

export interface Article {
  slug: string
  title: string
  summary: string
  topic: TopicKey | 'friends'
  ages: string
  illustration: string
  readMinutes: number
  status: 'draft' | 'reviewed'
  reviewedBy: string
  reviewedOn: string
  basedOn: SourceLink[]
  furtherReading: SourceLink[]
  blocks: Block[]
}

const files = import.meta.glob('../../../content/articles/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

function parseFrontmatter(raw: string): [Record<string, string | string[]>, string] {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!match) return [{}, raw]
  const meta: Record<string, string | string[]> = {}
  let listKey = ''
  for (const line of match[1].split('\n')) {
    const item = line.match(/^\s+-\s+(.*)$/)
    if (item && listKey) {
      ;(meta[listKey] as string[]).push(item[1].trim())
      continue
    }
    const kv = line.match(/^([a-z_]+):\s*(.*)$/)
    if (!kv) continue
    if (kv[2] === '') {
      listKey = kv[1]
      meta[kv[1]] = []
    } else {
      listKey = ''
      meta[kv[1]] = kv[2].trim()
    }
  }
  return [meta, match[2]]
}

function links(value: string | string[] | undefined): SourceLink[] {
  if (!Array.isArray(value)) return []
  return value.map((line) => {
    const [pub, title, url] = line.split('|').map((s) => s.trim())
    return { pub, title, url }
  })
}

function parseBody(body: string): Block[] {
  const blocks: Block[] = []
  const paragraphs = body.trim().split(/\n\s*\n/)
  for (const chunk of paragraphs) {
    const text = chunk.trim()
    const illo = text.match(/^\[\[illo:([a-z0-9_]+)\|(.*)\]\]$/)
    if (illo) blocks.push({ type: 'illo', name: illo[1], caption: illo[2] })
    else if (text.startsWith('### ')) blocks.push({ type: 'h3', text: text.slice(4) })
    else if (text.startsWith('## ')) blocks.push({ type: 'h2', text: text.slice(3) })
    else if (text.startsWith('> ')) {
      const quote = text.replace(/^> ?/gm, '')
      const say = quote.match(/^Try saying:\s*(.*)$/s)
      blocks.push(say ? { type: 'say', text: say[1] } : { type: 'quote', text: quote })
    } else if (/^- /.test(text)) blocks.push({ type: 'list', items: text.split('\n').map((l) => l.replace(/^- /, '')) })
    else blocks.push({ type: 'p', text: text.replace(/\n/g, ' ') })
  }
  return blocks
}

export const ARTICLES: Article[] = Object.values(files)
  .map((raw) => {
    const [m, body] = parseFrontmatter(raw)
    const s = (k: string) => (typeof m[k] === 'string' ? (m[k] as string) : '')
    return {
      slug: s('slug'),
      title: s('title'),
      summary: s('summary'),
      topic: s('topic') as Article['topic'],
      ages: s('ages'),
      illustration: s('illustration'),
      readMinutes: Number(s('read_minutes')) || 4,
      status: s('status') === 'reviewed' ? 'reviewed' : 'draft',
      reviewedBy: s('reviewed_by'),
      reviewedOn: s('reviewed_on'),
      basedOn: links(m.based_on),
      furtherReading: links(m.further_reading),
      blocks: parseBody(body),
    } satisfies Article
  })
  .filter((a) => a.slug && a.title)
  .sort((a, b) => a.title.localeCompare(b.title))

/** Splits **bold** and *italic* runs so components can render them as elements */
export function inlineRuns(text: string): { text: string; bold?: boolean; italic?: boolean }[] {
  return text
    .split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('**') ? { text: part.slice(2, -2), bold: true } : part.startsWith('*') ? { text: part.slice(1, -1), italic: true } : { text: part },
    )
}

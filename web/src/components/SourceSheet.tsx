import { Icon } from './Icon'
import { Sheet, SheetHeader } from './Sheet'

export interface SourceView {
  pub: string
  publisher: string
  title: string
  section?: string
  excerpt: string
  url: string
  attribution?: string
}

export function SourceSheet({ source, onClose }: { source: SourceView; onClose: () => void }) {
  let host = ''
  try {
    host = new URL(source.url).hostname.replace(/^www\./, '')
  } catch {
    host = 'the source'
  }
  return (
    <Sheet label="Source" onClose={onClose}>
      <SheetHeader
        onClose={onClose}
        title={
          <div className="flex items-center gap-2.5">
            <span className="rounded-full bg-t3 px-2.5 py-1 text-xs font-black text-accent">{source.pub}</span>
            <span className="truncate text-sm text-muted">{source.publisher}</span>
          </div>
        }
      />
      <h2 className="mt-2 text-xl font-black leading-snug">{source.title}</h2>
      {source.section && <p className="mt-1.5 text-sm font-extrabold text-muted">Section: {source.section}</p>}
      <blockquote className="mt-3 whitespace-pre-line rounded-2xl bg-soft px-4 py-3.5 text-[15px] leading-relaxed">“{source.excerpt.trim()}”</blockquote>
      {source.attribution && <p className="mt-2 text-xs leading-relaxed text-muted">{source.attribution}</p>}
      <a href={source.url} target="_blank" rel="noopener noreferrer"
        className="mt-3 flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border-[1.5px] border-line font-extrabold text-accent hover:bg-soft">
        Read the full page on {host} <Icon name="external" size={16} strokeWidth={2.4} />
      </a>
    </Sheet>
  )
}

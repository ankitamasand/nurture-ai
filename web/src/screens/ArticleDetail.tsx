import { Fragment } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { BackButton } from '../components/BackButton'
import { Illustration } from '../components/Illustration'
import { ARTICLES, inlineRuns, type Block, type SourceLink } from '../lib/articles'
import { displayName } from '../lib/format'
import { useStore } from '../lib/useStore'

function Inline({ text }: { text: string }) {
  return (
    <>
      {inlineRuns(text).map((run, i) =>
        run.bold ? <strong key={i} className="font-black">{run.text}</strong> : run.italic ? <em key={i}>{run.text}</em> : <Fragment key={i}>{run.text}</Fragment>,
      )}
    </>
  )
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'h2':
      return <h2 className="mt-4 text-[21px] font-black leading-tight">{block.text}</h2>
    case 'h3':
      return <h3 className="mt-2 text-[17px] font-black leading-snug">{block.text}</h3>
    case 'p':
      return <p className="text-[16px] leading-[1.65]"><Inline text={block.text} /></p>
    case 'list':
      return (
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[16px] leading-relaxed">
          {block.items.map((item, i) => <li key={i}><Inline text={item} /></li>)}
        </ul>
      )
    case 'say':
      return (
        <figure className="flex flex-col gap-1 rounded-[18px] border-l-4 border-brand bg-t3 px-4 py-3">
          <figcaption className="text-[11px] font-black uppercase tracking-wider text-accent">Try saying</figcaption>
          <blockquote className="text-[16px] font-bold leading-snug"><Inline text={block.text} /></blockquote>
        </figure>
      )
    case 'quote':
      return <blockquote className="border-l-4 border-line pl-3 text-[16px] italic leading-relaxed"><Inline text={block.text} /></blockquote>
    case 'illo':
      return (
        <figure className="my-1 flex flex-col overflow-hidden rounded-[20px] bg-card shadow-card">
          <Illustration name={block.name} className="block h-auto max-h-[230px] w-full" />
          <figcaption className="px-4 py-3 text-center text-[14px] leading-snug text-muted">{block.caption}</figcaption>
        </figure>
      )
  }
}

function LinkList({ title, links, note }: { title: string; links: SourceLink[]; note: string }) {
  if (!links.length) return null
  return (
    <section className="flex flex-col gap-2 rounded-[20px] bg-card p-4">
      <h2 className="text-xs font-black uppercase tracking-wider text-muted">{title}</h2>
      <p className="text-[13px] leading-snug text-muted">{note}</p>
      <ul className="flex flex-col gap-2">
        {links.map((l) => (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noreferrer" className="flex flex-col rounded-[14px] border-[1.5px] border-line px-3 py-2.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-accent">{l.pub}</span>
              <span className="text-[14px] font-bold leading-snug">{l.title} ↗</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function ArticleDetail() {
  const { slug } = useParams()
  const { ask, child } = useStore()
  const navigate = useNavigate()
  const article = ARTICLES.find((a) => a.slug === slug)
  if (!article) return <Navigate to="/blogs" replace />

  return (
    <main className="flex min-h-dvh flex-col">
      <div className="relative shrink-0 bg-t4">
        <BackButton fallback="/blogs" className="absolute left-3 top-3 z-10 !rounded-full bg-white text-[#2A2547]" />
        <Illustration name={article.illustration} className="h-auto w-full" />
      </div>
      <article className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-2">
          <h1 className="text-[28px] font-black leading-tight">{article.title}</h1>
          <p className="text-[16px] leading-snug text-muted">{article.summary}</p>
          <div className="flex flex-wrap gap-2">
            {[`${article.readMinutes} min read`, `Ages ${article.ages.replace('-', '–')}`].map((p) => (
              <span key={p} className="rounded-full bg-card px-3 py-1.5 text-[13px] font-extrabold">{p}</span>
            ))}
            {article.status === 'draft' ? (
              <span className="rounded-full bg-warn-bg px-3 py-1.5 text-[13px] font-extrabold text-warn">Draft · awaiting expert review</span>
            ) : (
              <span className="rounded-full bg-t4 px-3 py-1.5 text-[13px] font-extrabold">Reviewed by {article.reviewedBy}</span>
            )}
          </div>
        </div>

        {article.blocks.map((block, i) => <BlockView key={i} block={block} />)}

        <button
          onClick={() => navigate(`/ask/${ask(`I read "${article.title}". How can I use this with ${displayName(child)}?`)}`)}
          className="mt-2 h-[52px] rounded-2xl bg-brand font-black text-white">
          Ask Nurture about {displayName(child)}
        </button>

        <LinkList title="Based on" links={article.basedOn} note="Written by Nurture in our own words, drawing on this public guidance." />
        <LinkList title="Further reading" links={article.furtherReading} note="Trusted pages from other organisations, if you'd like to go deeper." />
      </article>
    </main>
  )
}

import pretendData from '../../../content/curated/pretend.json'

// Big pretend-play games: longer, story-shaped play for a parent and child.
// These are one mother's own games with her 3-year-old daughter, written up by people, never by the LLM.
// Shared as a parent's experience, so no publisher citations.

export const PRETEND_INTRO = pretendData.intro

export type PlayTheme = 'shops' | 'helpers' | 'adventures'

export const PLAY_THEMES: Record<PlayTheme, { label: string; sub: string; tint: string }> = {
  shops: { label: 'Shops and money', sub: 'Buying, selling, counting and chatting', tint: 'bg-t2' },
  helpers: { label: 'Helpers and grown-up jobs', sub: 'Police, teachers, designers and the people who keep us safe', tint: 'bg-t1' },
  adventures: { label: 'Big adventures', sub: 'Farms, monsters, dinosaurs, pirates and space', tint: 'bg-t4' },
}

export interface PretendGame {
  id: string
  title: string
  theme: PlayTheme
  mins: number
  ages: string
  /** Who {n} plays, and who you play */
  childRole: string
  yourRole: string
  need: string
  /** The story, scene by scene */
  scenes: string[]
  /** Lines for the grown-up to say, in character */
  lines: string[]
  /** How to stretch it for older children or longer play */
  bigger: string
  builds: string[]
  /** A real moment from our own play, in the mother's words */
  story?: string
  /** Optional safety or kindness note */
  note?: string
}

export const PRETEND_GAMES = pretendData.games as PretendGame[]

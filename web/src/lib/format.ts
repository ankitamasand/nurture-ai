import type { Child, Gender } from './store'

// Small display helpers shared by screens

const PRONOUNS: Record<Gender, { s: string; o: string; p: string }> = {
  girl: { s: 'she', o: 'her', p: 'her' },
  boy: { s: 'he', o: 'him', p: 'his' },
  none: { s: 'they', o: 'them', p: 'their' },
}

export const pronouns = (gender: Gender) => PRONOUNS[gender]

export function displayName(child: Child | null): string {
  return child?.name.trim() || 'your child'
}

export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return new Date(ts).toLocaleDateString(undefined, { weekday: 'short' })
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

export function greeting(): string {
  const h = new Date().getHours()
  if (h < 5) return 'Up late'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

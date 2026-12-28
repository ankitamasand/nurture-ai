import type { Gender } from '../lib/store'

const LOOKS: Record<Gender, { bg: string; hair: string; color: string; tails: boolean; band: boolean }> = {
  girl: { bg: '#FFE3D6', hair: 'M30 64 Q30 32 60 32 Q90 32 90 64 Q80 48 60 46 Q40 48 30 64 Z', color: '#6B3F2A', tails: true, band: false },
  boy: { bg: '#DCEBFB', hair: 'M30 62 Q32 34 60 34 Q88 34 90 62 Q84 50 72 48 Q64 54 50 48 Q38 50 30 62 Z', color: '#3B2F2A', tails: false, band: false },
  none: { bg: '#E3F5EC', hair: 'M28 60 Q30 28 60 28 Q90 28 92 60 Z', color: '#5847C7', tails: false, band: true },
}

export function Avatar({ gender, size = 48 }: { gender: Gender; size?: number }) {
  const look = LOOKS[gender]
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" className="shrink-0">
      <circle cx="60" cy="60" r="60" fill={look.bg} />
      {look.tails && (
        <>
          <circle cx="28" cy="64" r="10" fill={look.color} />
          <circle cx="92" cy="64" r="10" fill={look.color} />
        </>
      )}
      <circle cx="60" cy="68" r="30" fill="#F2C6A8" />
      <path d={look.hair} fill={look.color} />
      {look.band && (
        <>
          <rect x="28" y="52" width="64" height="10" rx="5" fill="#7A6BE0" />
          <circle cx="60" cy="27" r="7" fill="#FFD36E" />
        </>
      )}
      <circle cx="50" cy="70" r="3.2" fill="#2A2547" />
      <circle cx="70" cy="70" r="3.2" fill="#2A2547" />
      <circle cx="43" cy="79" r="5" fill="#F49AB4" opacity="0.6" />
      <circle cx="77" cy="79" r="5" fill="#F49AB4" opacity="0.6" />
      <path d="M52 81 Q60 88 68 81" stroke="#2A2547" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  )
}

import { ILLUSTRATIONS } from '../lib/illustrations'

interface Props {
  name: string
  className?: string
  /** Pass a label only when the picture carries meaning; most are decorative. */
  label?: string
}

export function Illustration({ name, className, label }: Props) {
  const art = ILLUSTRATIONS[name] ?? ILLUSTRATIONS.t_other
  return (
    <svg
      viewBox={art.viewBox}
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      // Static markup from lib/illustrations.ts, drawn for the app. Never user content.
      dangerouslySetInnerHTML={{ __html: art.body }}
    />
  )
}

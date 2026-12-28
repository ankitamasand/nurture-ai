import { useNavigate } from 'react-router'
import { Icon } from './Icon'

/** Goes back in history when there is some, otherwise to a sensible screen. */
export function BackButton({ fallback = '/', className = '' }: { fallback?: string; className?: string }) {
  const navigate = useNavigate()
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback))
  return (
    <button onClick={goBack} aria-label="Back" className={`grid size-11 place-items-center rounded-2xl ${className}`}>
      <Icon name="back" size={22} />
    </button>
  )
}

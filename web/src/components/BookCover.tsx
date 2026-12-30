import { useState } from 'react'
import type { Book } from '../lib/content'
import { ILLUSTRATIONS } from '../lib/illustrations'
import { Illustration } from './Illustration'

/** A book's picture: the real Open Library cover when there is one, else the drawn illustration */
export function BookCover({ book, className }: { book: Book; className: string }) {
  const [failed, setFailed] = useState(false)
  if (book.coverUrl && !failed) {
    return <img src={book.coverUrl} alt="" loading="lazy" onError={() => setFailed(true)} className={`${className} object-contain`} />
  }
  const drawn = `b_${book.id}`
  return drawn in ILLUSTRATIONS ? <Illustration name={drawn} className={className} /> : null
}

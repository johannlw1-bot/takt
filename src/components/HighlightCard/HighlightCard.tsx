import type { ReactNode } from 'react'
import './HighlightCard.css'

interface HighlightCardProps {
  label: string
  children: ReactNode
  detail?: ReactNode
  /** Makes the card a button (e.g. open the trip). */
  onClick?: () => void
}

/** A small stat card: uppercase label, one line of content, one muted detail line. */
export function HighlightCard({ label, children, detail, onClick }: HighlightCardProps) {
  const body = (
    <>
      <span className="highlight-card__label">{label}</span>
      <span className="highlight-card__main">{children}</span>
      {detail && <span className="highlight-card__detail">{detail}</span>}
    </>
  )
  return onClick ? (
    <button type="button" className="highlight-card highlight-card--button" onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className="highlight-card">{body}</div>
  )
}

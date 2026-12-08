import type { ReactNode } from 'react'
import './PassportSection.css'

/** A titled block of the passport page (title in Departure Mono, like a board heading). */
export function PassportSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="passport-section">
      <h2 className="passport-section__title">{title}</h2>
      {children}
    </section>
  )
}

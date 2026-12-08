import { forwardRef, type ReactNode } from 'react'
import './Page.css'

interface PageProps {
  children: ReactNode
  /** false while another view (a trip's detail) covers the page: kept, with its scroll position. */
  visible?: boolean
}

/** A main screen: scrolls on its own, leaves room for the floating tab bar. */
export const Page = forwardRef<HTMLDivElement, PageProps>(function Page({ children, visible = true }, ref) {
  return (
    <div ref={ref} className={`page${visible ? '' : ' page--hidden'}`}>
      <div className="page__content">{children}</div>
    </div>
  )
})

interface PageHeaderProps {
  /** Small line above the title (a date, a tagline). */
  eyebrow?: ReactNode
  title: ReactNode
  /** Round icon buttons on the right. */
  actions?: ReactNode
}

export function PageHeader({ eyebrow, title, actions }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        {eyebrow && <p className="page-header__eyebrow">{eyebrow}</p>}
        <h1 className="page-header__title">{title}</h1>
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  )
}

/** A titled block inside a page. */
export function PageSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="page-section">
      <h2 className="page-section__title">{title}</h2>
      {children}
    </section>
  )
}

import { useI18n, type Locale } from '../../i18n/context'
import { formatNumber, shortDay } from '../../lib/format'
import type { KlimaTicket, KlimaTicketBalance } from '../../lib/klimaTicket'
import './KlimaTicketCard.css'

const euros = (n: number, locale: Locale) => `${formatNumber(Math.round(n), locale)} €`

/**
 * "Did it pay off?": the verdict first, then the ticket price against the estimated single
 * tickets as two thin bars (the larger one full width), the rides counted and an honest note.
 */
export function KlimaTicketCard({ ticket, balance }: { ticket: KlimaTicket; balance: KlimaTicketBalance }) {
  const { t, locale } = useI18n()
  const max = Math.max(balance.priceEur, balance.valueEur, 1)
  const paid = balance.balanceEur >= 0
  const rows = [
    { key: 'ticket', label: t('klima.ticket'), eur: balance.priceEur },
    { key: 'singles', label: t('klima.singles'), eur: balance.valueEur },
  ]
  return (
    <div className="klima-card card">
      <p className="klima-card__verdict">{t(paid ? 'klima.yes' : 'klima.notYet').replace('{eur}', euros(Math.abs(balance.balanceEur), locale))}</p>
      <ul className="klima-card__rows">
        {rows.map((row) => (
          <li key={row.key} className={`klima-card__row klima-card__row--${row.key}`}>
            <span>{row.label}</span>
            <span className="klima-card__eur">{euros(row.eur, locale)}</span>
            <span className="klima-card__track" aria-hidden="true">
              <span style={{ width: `${Math.max((row.eur / max) * 100, 1.5)}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <p className="klima-card__meta">
        {t('klima.rides').replace('{count}', formatNumber(balance.rides, locale))}
        <br />
        {shortDay(ticket.from, locale)} – {shortDay(ticket.to, locale)}
      </p>
      <p className="klima-card__meta">{t('klima.note')}</p>
    </div>
  )
}

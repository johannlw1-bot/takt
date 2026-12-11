import { useState } from 'react'
import { useI18n } from '../../i18n/context'
import { oneYearFrom, type KlimaTicket } from '../../lib/klimaTicket'
import { useSettings } from '../../settings/context'
import { SegmentedControl } from '../SegmentedControl/SegmentedControl'

const today = () => new Date().toISOString().slice(0, 10)

/** KlimaTicket on/off, its price and validity. Saved as you type. */
export function KlimaTicketSection() {
  const { t } = useI18n()
  const { settings, updateSettings } = useSettings()
  const ticket = settings.klimaTicket
  // The price as typed ("1.179,30" or "1179.30"), so the field doesn't jump while typing.
  const [price, setPrice] = useState(ticket?.priceEur ? String(ticket.priceEur) : '')

  const save = (patch: Partial<KlimaTicket>) => ticket && updateSettings({ klimaTicket: { ...ticket, ...patch } })

  return (
    <div className="settings__fields">
      <SegmentedControl<'off' | 'on'>
        label={t('klima.settings')}
        value={ticket ? 'on' : 'off'}
        onChange={(v) => {
          const from = today()
          updateSettings({ klimaTicket: v === 'on' ? { priceEur: Number(price.replace(',', '.')) || 0, from, to: oneYearFrom(from) } : null })
        }}
        options={[
          { value: 'off', label: t('lab.off') },
          { value: 'on', label: t('lab.on') },
        ]}
      />
      {ticket && (
        <>
          <label className="field">
            <span className="field-label">{t('klima.price')}</span>
            <input
              className="field-input"
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value)
                const n = Number(e.target.value.replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'))
                save({ priceEur: Number.isFinite(n) && n > 0 ? n : 0 })
              }}
            />
          </label>
          <div className="settings__row">
            <label className="field">
              <span className="field-label">{t('klima.from')}</span>
              <input className="field-input" type="date" value={ticket.from} onChange={(e) => e.target.value && save({ from: e.target.value, to: oneYearFrom(e.target.value) })} />
            </label>
            <label className="field">
              <span className="field-label">{t('klima.to')}</span>
              <input className="field-input" type="date" value={ticket.to} min={ticket.from} onChange={(e) => e.target.value && save({ to: e.target.value })} />
            </label>
          </div>
        </>
      )}
    </div>
  )
}

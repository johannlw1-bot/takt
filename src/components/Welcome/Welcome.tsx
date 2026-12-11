import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { useSettings } from '../../settings/context'
import type { TransportMode } from '../../types/transit'
import './Welcome.css'

const PAGES = ['map', 'device', 'location'] as const
const MODES: TransportMode[] = ['train', 'metro', 'tram', 'bus', 'ferry', 'cable-car']

interface WelcomeProps {
  /** Nothing saved yet: people with trips never see the welcome. */
  firstRun: boolean
}

/** Three calm pages on the first start: what the app does, where data lives, when it asks for location. */
export function Welcome({ firstRun }: WelcomeProps) {
  const { t } = useI18n()
  const { settings, updateSettings, loaded } = useSettings()
  const [page, setPage] = useState(0)
  const ref = useRef<HTMLDialogElement>(null)
  const show = loaded && firstRun && !settings.welcomedAt

  useEffect(() => {
    const dialog = ref.current
    if (show && dialog && !dialog.open) dialog.showModal()
  }, [show])

  if (!show) return null
  const done = () => {
    ref.current?.close()
    updateSettings({ welcomedAt: new Date().toISOString() })
  }
  const key = PAGES[page]
  const last = page === PAGES.length - 1

  return (
    <dialog ref={ref} className="welcome" aria-labelledby="welcome-title" onCancel={done}>
      <div className="welcome__page">
        {key === 'map' && (
          <div className="welcome__modes" aria-hidden="true">
            {MODES.map((m) => (
              <span key={m} className="welcome__mode" style={{ background: `var(--mode-${m})` }} />
            ))}
          </div>
        )}
        <p className="welcome__step">{t('welcome.step').replace('{n}', String(page + 1)).replace('{total}', String(PAGES.length))}</p>
        <h2 id="welcome-title" className="welcome__title">{t(`welcome.${key}.title`)}</h2>
        <p className="welcome__body">{t(`welcome.${key}.body`)}</p>
      </div>
      <div className="welcome__actions">
        <button type="button" className="btn btn--primary" onClick={() => (last ? done() : setPage(page + 1))} autoFocus>
          {t(last ? 'welcome.start' : 'welcome.next')}
        </button>
        {!last && (
          <button type="button" className="btn btn--ghost" onClick={done}>
            {t('welcome.skip')}
          </button>
        )}
      </div>
    </dialog>
  )
}

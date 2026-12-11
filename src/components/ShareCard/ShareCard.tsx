import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { shareFileName } from '../../lib/shareCard'
import { useSettings } from '../../settings/context'
import type { Station, Trip } from '../../types/transit'
import { drawShareCard } from './drawShareCard'
import { shareContent, shareText } from './shareContent'
import './ShareCard.css'

interface ShareCardProps {
  trip: Trip
  stations: Map<string, Station>
  onClose: () => void
}

/**
 * A trip as an image to share: drawn offline on a canvas, shown as a preview, then handed to
 * the system share sheet (with the file) or saved as a PNG where sharing files isn't possible.
 */
export function ShareCard({ trip, stations, onClose }: ShareCardProps) {
  const { t, locale } = useI18n()
  const { settings, theme } = useSettings()
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState<boolean | null>(null)
  const content = shareContent(trip, stations, t, locale, settings.units)
  const name = shareFileName(content.from, content.to, trip.departure)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    let cancelled = false
    const el = canvas.current
    if (!el) return
    drawShareCard(el, content, theme)
      .then(() => new Promise<Blob | null>((resolve) => el.toBlob(resolve, 'image/png')))
      .then((blob) => {
        if (cancelled) return
        if (blob) setFile(new File([blob], name, { type: 'image/png' }))
        else setFailed(true)
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
    // Draw once per trip and theme; the content follows from them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip, theme, locale, settings.units])

  const canShareFile = !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })

  const share = async () => {
    if (!file) return
    if (canShareFile) {
      try {
        await navigator.share({ files: [file], title: `${content.from} → ${content.to}` })
      } catch {
        // Closing the share sheet is not an error.
      }
      return
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const copy = () =>
    navigator.clipboard
      .writeText(shareText(content))
      .then(() => setCopied(true))
      .catch(() => setCopied(false))

  return (
    <dialog
      ref={dialog}
      className="share-card"
      aria-labelledby="share-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === dialog.current && onClose()}
    >
      <h2 id="share-title" className="share-card__title">{t('share.title')}</h2>
      <canvas ref={canvas} className="share-card__image" role="img" aria-label={`${content.from} → ${content.to}`} />
      {failed && <p className="share-card__note" role="status">{t('share.failed')}</p>}
      <div className="share-card__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          {t('share.close')}
        </button>
        <button type="button" className="btn btn--primary" onClick={() => void share()} disabled={!file}>
          {t(canShareFile ? 'share.share' : 'share.save')}
        </button>
      </div>
      <button type="button" className="btn btn--link share-card__copy" onClick={() => void copy()}>
        {t('share.copyText')}
      </button>
      {copied != null && (
        <p className="share-card__note" role="status">
          {t(copied ? 'share.copied' : 'share.copyFailed')}
        </p>
      )}
    </dialog>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../i18n/context'
import type { WrappedYear } from '../../lib/wrapped'
import { useSettings } from '../../settings/context'
import type { Station } from '../../types/transit'
import { drawSlide, SLIDES } from './drawWrapped'
import { wrappedContent } from './wrappedContent'
import './Wrapped.css'

interface WrappedProps {
  year: WrappedYear
  stations: Map<string, Station>
  onClose: () => void
}

/**
 * The year in review: five story images (1080×1920) drawn offline, side by side to swipe through,
 * shared together through the system share sheet or saved as PNGs.
 */
export function Wrapped({ year, stations, onClose }: WrappedProps) {
  const { t, locale } = useI18n()
  const { settings, theme } = useSettings()
  const dialog = useRef<HTMLDialogElement>(null)
  const canvases = useRef<(HTMLCanvasElement | null)[]>([])
  const [files, setFiles] = useState<File[]>([])
  const content = useMemo(() => wrappedContent(year, stations, t, locale, settings.units), [year, stations, t, locale, settings.units])

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    let cancelled = false
    const draw = async () => {
      const out: File[] = []
      for (const [i, slide] of SLIDES.entries()) {
        const canvas = canvases.current[i]
        if (!canvas) continue
        await drawSlide(canvas, slide, content, theme)
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
        if (blob) out.push(new File([blob], `transitly-${year.year}-${i + 1}-${slide}.png`, { type: 'image/png' }))
      }
      if (!cancelled) setFiles(out)
    }
    void draw()
    return () => {
      cancelled = true
    }
  }, [content, theme, year.year])

  const canShare = files.length > 0 && typeof navigator.canShare === 'function' && navigator.canShare({ files })

  const share = async () => {
    if (canShare) {
      try {
        await navigator.share({ files, title: t('wrapped.title').replace('{year}', String(year.year)) })
      } catch {
        // Closing the share sheet is not an error.
      }
      return
    }
    for (const file of files) {
      const url = URL.createObjectURL(file)
      Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="wrapped"
      aria-labelledby="wrapped-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <h2 id="wrapped-title" className="wrapped__title">{t('wrapped.title').replace('{year}', String(year.year))}</h2>
      <ol className="wrapped__slides">
        {SLIDES.map((slide, i) => (
          <li key={slide} className="wrapped__slide">
            <canvas
              ref={(el) => {
                canvases.current[i] = el
              }}
              className="wrapped__image"
              role="img"
              aria-label={t('wrapped.slide').replace('{n}', String(i + 1)).replace('{total}', String(SLIDES.length))}
            />
          </li>
        ))}
      </ol>
      <div className="wrapped__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          {t('share.close')}
        </button>
        <button type="button" className="btn btn--primary" onClick={() => void share()} disabled={files.length === 0}>
          {t(canShare ? 'wrapped.shareAll' : 'wrapped.saveAll')}
        </button>
      </div>
    </dialog>
  )
}

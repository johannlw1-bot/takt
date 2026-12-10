import { useI18n } from '../../i18n/context'
import { formatNumber } from '../../lib/format'
import type { NetworkProgress } from '../../lib/networks'
import { LinePlate } from '../LinePlate/LinePlate'
import './NetworkList.css'

/**
 * Networks whose lines you collect: per network the share ridden as a thin bar and every line as
 * a pill, ridden ones as the usual line pill, missing ones as a quiet dashed outline.
 */
export function NetworkList({ networks }: { networks: NetworkProgress[] }) {
  const { t, locale } = useI18n()
  const lang = locale === 'de' ? 'de' : 'en'
  return (
    <ul className="network-list">
      {networks.map(({ network, ridden }) => {
        const total = network.lines.length
        const done = ridden.size === total
        return (
          <li key={network.id} className="network-list__item card">
            <div className="network-list__head">
              <span className="network-list__name">{network.name[lang]}</span>
              <span className="network-list__count">
                {done
                  ? t('networks.complete')
                  : t('networks.progress').replace('{current}', formatNumber(ridden.size, locale)).replace('{total}', formatNumber(total, locale))}
              </span>
            </div>
            <span className="network-list__track" aria-hidden="true">
              <span style={{ width: `${(ridden.size / total) * 100}%` }} />
            </span>
            <ul className="network-list__lines" aria-label={network.name[lang]}>
              {network.lines.map((line) => (
                <li key={line}>
                  {ridden.has(line) ? (
                    <LinePlate mode={network.modes[0]} line={line} />
                  ) : (
                    <span className="network-list__missing" title={t('networks.missing')}>
                      <span className="sr-only">{t('networks.missing')}: </span>
                      {line}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        )
      })}
    </ul>
  )
}

import { useI18n } from '../../i18n/context'
import { compareDistance } from '../../lib/comparison'
import { formatDecimal, formatDistance, formatNumber, formatTravelTime } from '../../lib/format'
import { nextKmGoal } from '../../lib/milestones'
import type { Summary } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import { useCountUp } from '../../hooks/useCountUp'
import { ProgressRing } from '../ProgressRing/ProgressRing'
import { StatsRow } from '../StatsRow/StatsRow'
import './PassportHero.css'

/** The passport's main card: distance in a ring (progress to the next km badge), a comparison and four figures. */
export function PassportHero({ summary }: { summary: Summary }) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const goal = nextKmGoal(summary.km)
  // The big figure counts up once when the passport opens (instant with reduced motion).
  const counted = useCountUp(summary.km)
  const [value, unit] = splitUnit(formatDistance(counted, units, locale))
  const toGo = formatDistance(Math.ceil(goal.goal - summary.km), units, locale)
  const comparison = useComparisonText(summary.km)
  const time = formatTravelTime(summary.minutes, { days: t('unit.days'), hours: t('unit.hours'), minutes: t('unit.minutes') })

  return (
    <section className="passport-hero card">
      <ProgressRing
        progress={goal.progress}
        label={t('passport.ringLabel').replace('{km}', formatDistance(goal.goal, 'km', locale))}
      >
        <span className="passport-hero__value">{value}</span>
        <span className="passport-hero__unit">{unit}</span>
      </ProgressRing>
      <div className="passport-hero__text">
        {comparison && <p className="passport-hero__comparison">{comparison}</p>}
        <p className="passport-hero__goal">
          {/* The goal is a badge, and badges are named in km ("1,000 km"), whatever the units. */}
          {t('passport.toGoal').replace('{rest}', toGo).replace('{goal}', formatDistance(goal.goal, 'km', locale))}
        </p>
      </div>
      <div className="passport-hero__facts">
        <StatsRow
          columns={2}
          items={[
            { label: t('passport.trips'), value: formatNumber(summary.trips, locale) },
            { label: t('passport.countries'), value: formatNumber(summary.countries, locale) },
            { label: t('passport.stations'), value: formatNumber(summary.stations, locale) },
            { label: t('passport.time'), value: summary.minutes > 0 ? time : '–' },
          ]}
        />
      </div>
    </section>
  )
}

function splitUnit(text: string): [string, string] {
  const i = text.lastIndexOf(' ')
  return i > 0 ? [text.slice(0, i), text.slice(i + 1)] : [text, '']
}

function useComparisonText(km: number): string | null {
  const { t, locale } = useI18n()
  const c = compareDistance(km)
  switch (c.kind) {
    case 'ring':
      return t('compare.ring').replace('{n}', formatNumber(c.times, locale))
    case 'route':
      return t('compare.route').replace('{from}', t(c.from)).replace('{to}', t(c.to))
    case 'laps':
      return t('passport.earthLaps').replace('{n}', formatDecimal(c.laps, locale, c.laps < 10 ? 1 : 0))
    default:
      return null
  }
}

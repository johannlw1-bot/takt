import { formatCo2, formatDistance, formatMinutes, lineLabel, localDateLong, localTime, shortStationName } from '../../lib/format'
import { legPath } from '../../lib/tripGeometry'
import { tripFigures } from '../../lib/tripFigures'
import type { I18nValue, Locale } from '../../i18n/context'
import type { Units } from '../../settings/settings'
import type { Station, Trip } from '../../types/transit'
import type { ShareCardContent } from './drawShareCard'

/** The texts and track for a trip's share image. */
export function shareContent(trip: Trip, stations: Map<string, Station>, t: I18nValue['t'], locale: Locale, units: Units): ShareCardContent {
  const origin = stations.get(trip.originId)
  const tz = origin?.tz
  const paths = trip.legs.map((leg) => legPath(leg, stations))
  const { km, co2Kg, minutes } = tripFigures(trip, stations)
  const times = [localTime(trip.departure, tz), trip.arrival && localTime(trip.arrival, tz)].filter(Boolean).join(' – ')
  return {
    track: paths.flatMap((p) => p?.path ?? []),
    dashed: paths.every((p) => !p || p.dashed),
    from: shortStationName(origin?.name ?? '?'),
    to: shortStationName(stations.get(trip.destinationId)?.name ?? '?'),
    lines: trip.legs.map((leg) => ({ mode: leg.mode, label: leg.line ? lineLabel(leg.line, t(`mode.${leg.mode}`)) : t(`mode.${leg.mode}`) })),
    when: `${localDateLong(trip.departure, locale, tz)} · ${times}`,
    stats: [
      { label: t('detail.distance'), value: formatDistance(km, units, locale) },
      { label: t('detail.duration'), value: minutes > 0 ? formatMinutes(minutes, { hours: t('unit.hours'), minutes: t('unit.minutes') }) : '–' },
      { label: t('profile.co2'), value: formatCo2(co2Kg, locale) },
    ],
    brand: t('app.name'),
    attribution: t('share.attribution'),
  }
}

/**
 * The same card as plain text, for a chat: "Villach → Wien / RJX 638 · Tue, 15 Dec 2026 · 07:13 – 10:47 /
 * 375 km · 3 h 34 min · 52 kg CO₂ saved". Distance and time speak for themselves; the CO₂ figure keeps its label.
 */
export function shareText(content: ShareCardContent): string {
  const [distance, duration, co2] = content.stats
  return [
    `${content.from} → ${content.to}`,
    [content.lines.map((l) => l.label).join(', '), content.when].filter(Boolean).join(' · '),
    [distance?.value, duration?.value, co2 && `${co2.value} ${co2.label}`].filter((v) => v && v !== '–').join(' · '),
  ].join('\n')
}

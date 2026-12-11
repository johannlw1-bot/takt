import type { I18nValue, Locale } from '../../i18n/context'
import { dateLocale, formatCo2, formatDistance, formatNumber, formatTravelTime, lineLabel, shortStationName } from '../../lib/format'
import type { DayArc } from '../../lib/dayClock'
import type { WrappedYear } from '../../lib/wrapped'
import type { Units } from '../../settings/settings'
import type { LonLat, Station, TransportMode } from '../../types/transit'

/** One big figure with its label. */
export interface Figure {
  value: string
  label: string
}

/** Every text and shape of the five story images, translated and formatted. */
export interface WrappedContent {
  brand: string
  year: string
  cover: { title: string; line: string }
  map: { title: string; caption: string; tracks: LonLat[][]; attribution: string }
  numbers: { title: string; figures: Figure[] }
  favorites: { title: string; lineTitle: string; line?: { mode: TransportMode; label: string; caption: string }; blocks: Figure[] }
  rhythm: { title: string; caption: string; arcs: DayArc[]; figures: Figure[] }
}

const MONDAY = Date.UTC(2024, 0, 1)

export function wrappedContent(y: WrappedYear, stations: Map<string, Station>, t: I18nValue['t'], locale: Locale, units: Units): WrappedContent {
  const s = y.stats.summary
  const km = formatDistance(s.km, units, locale)
  const n = (v: number) => formatNumber(v, locale)
  // "1 Land" / "4 Länder".
  const count = (key: 'wrapped.stations' | 'wrapped.countries', v: number) => t(`${key}.${v === 1 ? 'one' : 'other'}`).replace('{count}', n(v))
  const top = y.stats.topLines[0]
  const route = y.stats.topRoute
  const name = (id: string) => shortStationName(stations.get(id)?.name ?? '?')
  const weekday =
    y.busiestWeekday == null ? '' : new Intl.DateTimeFormat(dateLocale(locale), { weekday: 'long', timeZone: 'UTC' }).format(new Date(MONDAY + y.busiestWeekday * 86_400_000))

  const blocks: Figure[] = []
  if (route) blocks.push({ label: t('wrapped.topRoute'), value: `${name(route.fromId)} ⇄ ${name(route.toId)}` })
  if (y.stats.topStation) blocks.push({ label: t('wrapped.topStation'), value: shortStationName(y.stats.topStation.station.name) })

  return {
    brand: t('app.name'),
    year: String(y.year),
    cover: { title: t('wrapped.cover'), line: `${t('wrapped.trips').replace('{count}', n(s.trips))} · ${km}` },
    map: {
      title: t('wrapped.mapTitle'),
      caption: `${count('wrapped.stations', s.stations)} · ${count('wrapped.countries', s.countries)}`,
      tracks: y.tracks,
      attribution: t('share.attribution'),
    },
    numbers: {
      title: t('wrapped.numbers'),
      figures: [
        { value: km, label: t('wrapped.distance') },
        { value: formatTravelTime(s.minutes, { days: t('unit.days'), hours: t('unit.hours'), minutes: t('unit.minutes') }), label: t('wrapped.onBoard') },
        { value: n(s.trips), label: t('passport.trips') },
        { value: formatCo2(s.co2Kg, locale), label: t('profile.co2') },
      ],
    },
    favorites: {
      title: t('wrapped.favorites'),
      lineTitle: t('wrapped.topLine'),
      line: top && {
        mode: top.mode,
        label: lineLabel(top.line, t(`mode.${top.mode}`)),
        caption: t('wrapped.lineCount').replace('{count}', n(top.count)),
      },
      blocks,
    },
    rhythm: {
      title: y.type ? t(`dayClock.type.${y.type}`) : t('wrapped.rhythm'),
      caption: y.type ? t(`dayClock.caption.${y.type}`) : '',
      arcs: y.arcs,
      figures: weekday ? [{ value: weekday, label: t('wrapped.favoriteDay') }] : [],
    },
  }
}

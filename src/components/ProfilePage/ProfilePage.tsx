import { useMemo } from 'react'
import { useI18n } from '../../i18n/context'
import { computeBadges } from '../../lib/badges'
import { formatCo2, formatDistance, monthYear } from '../../lib/format'
import { firstTimes } from '../../lib/firsts'
import { firstTripStart } from '../../lib/memberSince'
import { networkProgress } from '../../lib/networks'
import { personalRecords } from '../../lib/records'
import { computeStats, realTrips } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import type { Station, Trip } from '../../types/transit'
import { BadgeGrid } from '../BadgeGrid/BadgeGrid'
import { FirstTimes } from '../FirstTimes/FirstTimes'
import { Icon } from '../Icon/Icon'
import { NetworkList } from '../NetworkList/NetworkList'
import { countryCounts } from '../../lib/countryCounts'
import { stopCollection } from '../../lib/stopCollection'
import { CountryList } from '../CountryList/CountryList'
import { Page, PageHeader, PageSection } from '../Page/Page'
import { StopCollection } from '../StopCollection/StopCollection'
import { ProfileCard } from '../ProfileCard/ProfileCard'
import { Records } from '../Records/Records'
import { StatsRow } from '../StatsRow/StatsRow'

interface ProfilePageProps {
  trips: Trip[] | undefined
  stations: Map<string, Station>
  visible: boolean
  onOpenSettings: () => void
  onOpenTrip: (tripId: number) => void
}

/** Profile: who you are and what you've collected. */
export function ProfilePage({ trips, stations, visible, onOpenSettings, onOpenTrip }: ProfilePageProps) {
  const { t, locale } = useI18n()
  const { name, home, units, memberSince } = useSettings().settings
  const summary = useMemo(() => computeStats(realTrips(trips ?? []), stations).summary, [trips, stations])
  const badges = useMemo(() => computeBadges(trips ?? [], stations), [trips, stations])
  const firsts = useMemo(() => firstTimes(trips ?? [], stations), [trips, stations])
  const records = useMemo(() => personalRecords(trips ?? [], stations), [trips, stations])
  const networks = useMemo(() => networkProgress(trips ?? [], stations), [trips, stations])
  const stops = useMemo(() => stopCollection(trips ?? [], stations), [trips, stations])
  const countries = useMemo(() => countryCounts(trips ?? [], stations), [trips, stations])
  const earned = badges.filter((b) => b.earnedAt).length
  const since: string[] = []
  const member = memberSince ? monthYear(memberSince, locale) : ''
  if (member) since.push(t('profile.memberSince').replace('{date}', member))
  const first = firstTripStart(trips ?? [], stations)
  const tripsMonth = first ? monthYear(first.iso, locale, first.tz) : ''
  // Trips logged from before joining (or imported): say since when they reach back.
  if (tripsMonth && tripsMonth !== member) since.push(t('profile.tripsSince').replace('{date}', tripsMonth))

  return (
    <Page visible={visible}>
      <PageHeader
        title={t('profile.title')}
        actions={
          <button type="button" className="icon-btn" onClick={onOpenSettings} aria-label={t('settings.open')} title={t('settings.open')}>
            <Icon name="settings" />
          </button>
        }
      />
      <ProfileCard name={name} home={home} since={since} onEdit={onOpenSettings}>
        <StatsRow
          items={[
            { label: t(units === 'mi' ? 'profile.mi' : 'profile.km'), value: formatDistance(summary.km, units, locale) },
            { label: t('profile.badges'), value: `${earned}/${badges.length}` },
            { label: t('profile.co2'), value: formatCo2(summary.co2Kg, locale) },
          ]}
        />
      </ProfileCard>
      <PageSection title={t('profile.badges')}>
        <BadgeGrid badges={badges} />
      </PageSection>
      {records.length > 0 && (
        <PageSection title={t('records.title')}>
          <Records records={records} stations={stations} onOpenTrip={onOpenTrip} />
        </PageSection>
      )}
      {firsts.length > 1 && (
        <PageSection title={t('firsts.title')}>
          <FirstTimes firsts={firsts} />
        </PageSection>
      )}
      {countries.length > 1 && (
        <PageSection title={t('countries.title')}>
          <CountryList countries={countries} />
        </PageSection>
      )}
      {stops.length > 0 && (
        <PageSection title={t('stops.title')}>
          <StopCollection stops={stops} />
        </PageSection>
      )}
      <PageSection title={t('networks.title')}>
        <NetworkList networks={networks} />
      </PageSection>
    </Page>
  )
}

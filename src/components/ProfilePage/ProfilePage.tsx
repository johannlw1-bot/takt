import { useMemo } from 'react'
import { useI18n } from '../../i18n/context'
import { computeBadges } from '../../lib/badges'
import { formatCo2, formatDistance } from '../../lib/format'
import { computeStats, realTrips } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import type { Station, Trip } from '../../types/transit'
import { BadgeGrid } from '../BadgeGrid/BadgeGrid'
import { Icon } from '../Icon/Icon'
import { Page, PageHeader, PageSection } from '../Page/Page'
import { ProfileCard } from '../ProfileCard/ProfileCard'
import { StatsRow } from '../StatsRow/StatsRow'

interface ProfilePageProps {
  trips: Trip[] | undefined
  stations: Map<string, Station>
  visible: boolean
  onOpenSettings: () => void
}

/** Profile: who you are and what you've collected. */
export function ProfilePage({ trips, stations, visible, onOpenSettings }: ProfilePageProps) {
  const { t, locale } = useI18n()
  const { name, home, units } = useSettings().settings
  const summary = useMemo(() => computeStats(realTrips(trips ?? []), stations).summary, [trips, stations])
  const badges = useMemo(() => computeBadges(trips ?? [], stations), [trips, stations])
  const earned = badges.filter((b) => b.earnedAt).length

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
      <ProfileCard name={name} home={home} onEdit={onOpenSettings}>
        <StatsRow
          items={[
            { label: t('profile.km'), value: formatDistance(summary.km, units, locale) },
            { label: t('profile.badges'), value: `${earned}/${badges.length}` },
            { label: t('profile.co2'), value: formatCo2(summary.co2Kg, locale) },
          ]}
        />
      </ProfileCard>
      <PageSection title={t('profile.badges')}>
        <BadgeGrid badges={badges} />
      </PageSection>
    </Page>
  )
}

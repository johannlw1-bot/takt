import { TRANSITOUS_SOURCES_URL } from "../../api/transitous";
import { useI18n } from "../../i18n/context";
import { PrivacyNote } from "../PrivacyNote/PrivacyNote";

const SOURCES = [
  {
    key: "settings.about.mapData",
    name: "© OpenStreetMap contributors (ODbL)",
    url: "https://www.openstreetmap.org/copyright",
  },
  {
    key: "settings.about.tiles",
    name: "OpenFreeMap",
    url: "https://openfreemap.org",
  },
  {
    key: "settings.about.routing",
    name: "Transitous",
    url: TRANSITOUS_SOURCES_URL,
  },
  {
    key: "settings.about.source",
    name: "GitHub",
    url: "https://github.com/johannlw1-bot/takt",
  },
] as const;

/** Version, data sources and attribution. */
export function AboutSection() {
  const { t } = useI18n();
  return (
    <>
      <dl className="settings__about">
        <div>
          <dt>{t("settings.about.version")}</dt>
          <dd className="settings__version">{__APP_VERSION__}</dd>
        </div>
        {SOURCES.map((s) => (
          <div key={s.key}>
            <dt>{t(s.key)}</dt>
            <dd>
              <a href={s.url} target="_blank" rel="noopener">
                {s.name}
              </a>
            </dd>
          </div>
        ))}
      </dl>
      <PrivacyNote />
    </>
  );
}

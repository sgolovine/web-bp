import { useTranslation } from 'react-i18next';
import { APP_VERSION } from './const/app-version';
import { DevToolsSwitch } from './dev-tools-switch';
import { FactRow, SettingsGroup } from './rows';

/** The app itself: its version, and the dev tools' switch. */
export function Info() {
  const { t } = useTranslation();
  return (
    <div className="pb-6">
      <SettingsGroup title={t('menu.info.app')}>
        {/* PLACE(updates), version: this row becomes the way to the release notes. */}
        <FactRow label={t('menu.info.versionLabel')} value={APP_VERSION} />
        {/* PLACE(updates), check: a "Check for updates" row goes here, an `ActionRow`. */}
      </SettingsGroup>
      <SettingsGroup title={t('menu.info.advanced')}>
        <DevToolsSwitch />
      </SettingsGroup>
    </div>
  );
}

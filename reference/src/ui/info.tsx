import { useTranslation } from 'react-i18next';
import { DevToolsSwitch } from './dev-tools-switch';
import { SettingsGroup } from './rows';
import { UpdateRows } from './update-rows';

/**
 * The app itself: its version with that version's notes, a check for updates, and the dev
 * tools' switch.
 */
export function Info() {
  const { t } = useTranslation();
  return (
    <div className="pb-6">
      <UpdateRows />
      <SettingsGroup title={t('menu.info.advanced')}>
        <DevToolsSwitch />
      </SettingsGroup>
    </div>
  );
}

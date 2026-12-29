import { useTranslation } from 'react-i18next';
import { CONFIRM_IDS } from '../store/const/settings';
import { CONFIRM_WORDS } from './const/confirm';
import { SettingsGroup, SwitchRow } from './rows';
import { useApp } from './use-app';

/**
 * A switch for every action that asks first. The rows come from `CONFIRM_IDS`, so a new
 * confirmation gets its switch by being listed there (the types then ask for its words).
 */
export function Confirmations() {
  const { t } = useTranslation();
  const { settings, setConfirm } = useApp();
  return (
    <div className="pb-6">
      <SettingsGroup title={t('menu.confirmations.group')}>
        {CONFIRM_IDS.map((id) => (
          <SwitchRow
            key={id}
            label={t(CONFIRM_WORDS[id].label)}
            note={t(CONFIRM_WORDS[id].note)}
            checked={settings.confirm[id]}
            onCheckedChange={(on) => setConfirm(id, on)}
          />
        ))}
      </SettingsGroup>
    </div>
  );
}

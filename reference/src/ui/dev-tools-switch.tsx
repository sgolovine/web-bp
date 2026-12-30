import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Confirm, ConfirmSheet } from './confirm';
import { SwitchRow } from './rows';
import { useApp } from './use-app';
import { useAsksFirst } from './use-asks-first';

/**
 * Turns the dev tools on, once the user confirms (unless Confirmations turns that off), or off
 * again. A confirmation that a switch opens: `Confirm` is controlled, with no trigger inside.
 */
export function DevToolsSwitch() {
  const { t } = useTranslation();
  const { settings, setDevTools } = useApp();
  const asksFirst = useAsksFirst('devTools');
  const [asking, setAsking] = useState(false);
  return (
    <>
      <SwitchRow
        label={t('menu.devTools.title')}
        note={t('menu.info.devTools.note')}
        checked={settings.devTools}
        onCheckedChange={(on) => (on && asksFirst ? setAsking(true) : setDevTools(on))}
      />
      <Confirm open={asking} onOpenChange={setAsking}>
        <ConfirmSheet
          title={t('menu.info.devTools.ask')}
          description={t('menu.info.devTools.warning')}
          keepLabel={t('menu.info.devTools.keep')}
          actLabel={t('menu.info.devTools.confirm')}
          onAct={() => setDevTools(true)}
        />
      </Confirm>
    </>
  );
}

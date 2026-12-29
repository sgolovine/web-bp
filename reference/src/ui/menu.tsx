import { BellRingIcon, GlobeIcon, InfoIcon, PaletteIcon, WrenchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AVAILABLE_LANGUAGES } from '../i18n/available';
import { APP_VERSION } from './const/app-version';
import { DESKTOP } from './const/media';
import { HubLink, HubLinks } from './rows';
import { useApp } from './use-app';
import { useAppearanceWords } from './use-appearance';
import { useMediaQuery } from './use-media-query';
import { sectionOfPath, sectionTitle } from './util/sections';
import { confirmStatus, languageStatus } from './util/settings';

/**
 * The Menu (Settings from md up), a hub: a row for each screen that belongs to no other
 * section. Each row says where its setting stands, so most visits end here.
 */
export function Menu() {
  const { t, i18n } = useTranslation();
  const { settings } = useApp();
  const desktop = useMediaQuery(DESKTOP);
  const appearance = useAppearanceWords();
  return (
    <div className="md:pt-4">
      <HubLinks label={sectionTitle(t, sectionOfPath('/menu'), desktop)}>
        <HubLink
          to="/menu/appearance"
          icon={PaletteIcon}
          label={t('menu.appearance.title')}
          status={appearance}
        />
        <HubLink
          to="/menu/confirmations"
          icon={BellRingIcon}
          label={t('menu.confirmations.title')}
          status={confirmStatus(t, settings)}
        />
        {/* with one language there is nothing to pick */}
        {AVAILABLE_LANGUAGES.length > 1 && (
          <HubLink
            to="/menu/language"
            icon={GlobeIcon}
            label={t('menu.language.title')}
            status={languageStatus(t, settings, i18n.resolvedLanguage ?? i18n.language)}
          />
        )}
        <HubLink
          to="/menu/info"
          icon={InfoIcon}
          label={t('menu.info.title')}
          status={t('menu.info.version', { version: APP_VERSION })}
        />
        {/* a setting decides, never the build: see `requireDevTools` */}
        {settings.devTools && (
          <HubLink
            to="/menu/dev"
            icon={WrenchIcon}
            label={t('menu.devTools.title')}
            status={t('menu.devTools.status')}
          />
        )}
      </HubLinks>
    </div>
  );
}

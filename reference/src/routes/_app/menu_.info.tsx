import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { INFO_RULES } from '@/ui/const/rules';
import { Info } from '@/ui/info';
import { SubScreen } from '@/ui/sub-screen';

/** The app itself, below the Menu: its version, its updates and the dev tools' switch. */
export const Route = createFileRoute('/_app/menu_/info')({ component: InfoRoute });

function InfoRoute() {
  const { t } = useTranslation();
  return (
    <SubScreen
      title={t('menu.info.title')}
      section="/menu"
      rulesTitle={t('menu.info.rules.title')}
      rules={INFO_RULES.map((rule) => t(rule))}
    >
      <Info />
    </SubScreen>
  );
}

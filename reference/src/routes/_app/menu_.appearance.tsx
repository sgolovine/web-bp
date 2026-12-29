import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Appearance } from '@/ui/appearance';
import { APPEARANCE_RULES } from '@/ui/const/rules';
import { SubScreen } from '@/ui/sub-screen';

/** The mode and the color theme, below the Menu. */
export const Route = createFileRoute('/_app/menu_/appearance')({ component: AppearanceRoute });

function AppearanceRoute() {
  const { t } = useTranslation();
  return (
    <SubScreen
      title={t('menu.appearance.title')}
      section="/menu"
      rulesTitle={t('menu.appearance.rules.title')}
      rules={APPEARANCE_RULES.map((rule) => t(rule))}
    >
      <Appearance />
    </SubScreen>
  );
}

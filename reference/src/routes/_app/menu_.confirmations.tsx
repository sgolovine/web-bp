import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Confirmations } from '@/ui/confirmations';
import { CONFIRM_RULES } from '@/ui/const/rules';
import { SubScreen } from '@/ui/sub-screen';

/** Which actions ask first, below the Menu. */
export const Route = createFileRoute('/_app/menu_/confirmations')({
  component: ConfirmationsRoute,
});

function ConfirmationsRoute() {
  const { t } = useTranslation();
  return (
    <SubScreen
      title={t('menu.confirmations.title')}
      section="/menu"
      rulesTitle={t('menu.confirmations.rules.title')}
      rules={CONFIRM_RULES.map((rule) => t(rule))}
    >
      <Confirmations />
    </SubScreen>
  );
}

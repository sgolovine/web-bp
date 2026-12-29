import { createFileRoute, redirect } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AVAILABLE_LANGUAGES } from '@/i18n/available';
import { LANGUAGE_RULES } from '@/ui/const/rules';
import { LanguageList } from '@/ui/language-list';
import { SubScreen } from '@/ui/sub-screen';

/** The language of the app, below the Menu. With one language there is nothing to pick. */
export const Route = createFileRoute('/_app/menu_/language')({
  beforeLoad: () => {
    if (AVAILABLE_LANGUAGES.length < 2) {
      throw redirect({ to: '/menu', replace: true });
    }
  },
  component: LanguageRoute,
});

function LanguageRoute() {
  const { t } = useTranslation();
  return (
    <SubScreen
      title={t('menu.language.title')}
      section="/menu"
      rulesTitle={t('menu.language.rules.title')}
      rules={LANGUAGE_RULES.map((rule) => t(rule))}
    >
      <LanguageList />
    </SubScreen>
  );
}

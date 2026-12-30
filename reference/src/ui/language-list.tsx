import { LoaderCircleIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { AVAILABLE_LANGUAGES, isLanguageChoice, languageName } from '../i18n/available';
import { systemLanguage } from '../i18n/i18n';
import type { LanguageChoice } from '../i18n/languages';
import { TAP_TARGET } from './const/tap-target';
import { useApp } from './use-app';

/**
 * The languages to pick from: System first, then each under its own name, so a user in the
 * wrong one can find theirs. The whole row picks. A language is a download, so the row picked
 * is checked at once and shows that it is loading; the texts change when it arrives.
 */
export function LanguageList() {
  const { t } = useTranslation();
  const { settings, language } = useApp();
  const system = systemLanguage();
  return (
    <div className="mx-auto w-full max-w-xl pb-6 md:px-4 md:pt-4">
      <RadioGroup
        aria-label={t('menu.language.title')}
        value={language.pending ?? settings.language}
        onValueChange={(value) => {
          if (isLanguageChoice(value)) {
            language.switchTo(value);
          }
        }}
        className="gap-0 divide-y border-b bg-card md:overflow-hidden md:rounded-xl md:border"
      >
        <LanguageRow
          choice="system"
          label={t('menu.language.system')}
          loading={language.pending === 'system'}
        >
          <span lang={system} className="text-xs text-muted-foreground">
            {languageName(system)}
          </span>
        </LanguageRow>
        {AVAILABLE_LANGUAGES.map(({ code, name }) => (
          <LanguageRow
            key={code}
            choice={code}
            label={name}
            lang={code}
            loading={language.pending === code}
          />
        ))}
      </RadioGroup>
    </div>
  );
}

function LanguageRow({
  choice,
  label,
  lang,
  loading,
  children,
}: {
  choice: LanguageChoice;
  label: string;
  /** The language `label` is written in, when that is not the page's. */
  lang?: string;
  loading: boolean;
  /** A line under the label. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the radio inside is the control
    <label
      className={`flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2 transition-colors hover:bg-accent active:bg-accent ${TAP_TARGET}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span lang={lang} className="font-semibold">
          {label}
        </span>
        {children}
      </span>
      {/* Always in the row, so that it moves nothing when it shows. It turns only while its row
          is loading: hidden by opacity alone, every row's would spin for as long as the screen
          is open, also under a sheet's blur, which costs frames on a phone. */}
      <LoaderCircleIcon
        role="img"
        aria-label={loading ? t('menu.language.loading') : undefined}
        aria-hidden={!loading}
        className={`size-4 shrink-0 text-muted-foreground ${loading ? 'motion-safe:animate-spin' : 'opacity-0'}`}
      />
      <RadioGroupItem value={choice} />
    </label>
  );
}

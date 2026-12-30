import { usePreference } from '@ui-sdk/react/preferences';
import { useTranslation } from 'react-i18next';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { colorScheme, theme } from '../store/appearance';
import { THEMES } from '../themes/registry';
import { MODE_ICONS, MODE_WORDS, MODES, type Mode } from './const/appearance';
import { TAP_TARGET } from './const/tap-target';
import { SettingsGroup } from './rows';

const isMode = (value: unknown): value is Mode => MODES.some((mode) => mode === value);

/**
 * The mode (System, Light or Dark) and the color theme. A choice applies at once and is saved
 * by the preference itself (`store/appearance.ts`), so the screen has no Save button.
 */
export function Appearance() {
  const { t } = useTranslation();
  const { value: mode } = usePreference(colorScheme);
  const { value: themeId } = usePreference(theme);
  return (
    <div className="pb-6">
      <SettingsGroup title={t('menu.appearance.mode')}>
        <RadioGroup
          aria-label={t('menu.appearance.mode')}
          value={mode}
          onValueChange={(value) => {
            if (isMode(value)) {
              colorScheme.set(value);
            }
          }}
          className="gap-0 divide-y"
        >
          {MODES.map((each) => {
            const Icon = MODE_ICONS[each];
            return (
              // biome-ignore lint/a11y/noLabelWithoutControl: the radio inside is the control
              <label
                key={each}
                className={`flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2 transition-colors hover:bg-accent active:bg-accent ${TAP_TARGET}`}
              >
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 font-semibold">{t(MODE_WORDS[each])}</span>
                <RadioGroupItem value={each} />
              </label>
            );
          })}
        </RadioGroup>
      </SettingsGroup>

      <section
        aria-label={t('menu.appearance.theme')}
        className="mx-auto w-full max-w-xl px-4 pt-6"
      >
        <h2 className="pb-2 font-heading text-base font-semibold">{t('menu.appearance.theme')}</h2>
        <RadioGroup
          aria-label={t('menu.appearance.theme')}
          value={themeId}
          onValueChange={(value) => {
            if (typeof value === 'string') {
              theme.set(value);
            }
          }}
          className="grid grid-cols-2 gap-3"
        >
          {THEMES.map((each) => (
            // Each card carries its own `data-theme`, so its swatches show that theme's colors
            // in the current mode, whatever theme the app is in.
            // biome-ignore lint/a11y/noLabelWithoutControl: the radio inside is the control
            <label
              key={each.id}
              data-theme={each.id}
              className={`flex min-h-20 cursor-pointer flex-col justify-between gap-3 rounded-xl border bg-background p-3 text-foreground transition-shadow has-data-checked:border-primary has-data-checked:ring-2 has-data-checked:ring-ring/50 ${TAP_TARGET}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span aria-hidden className="flex gap-1.5">
                  <span className="size-5 rounded-full border bg-background" />
                  <span className="size-5 rounded-full bg-primary" />
                  <span className="size-5 rounded-full bg-accent" />
                </span>
                <RadioGroupItem value={each.id} />
              </span>
              {/* a proper name, the same in every language */}
              <span className="text-sm font-semibold">{each.label}</span>
            </label>
          ))}
        </RadioGroup>
      </section>
    </div>
  );
}

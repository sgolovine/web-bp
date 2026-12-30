import { ShareIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { closeInstallHint, isInstallHintClosed } from '../store/install-hint';
import { APP_NAME } from './const/app-name';
import { isInstalledApp, isIosSafari } from './util/device';

/**
 * The Add to Home Screen hint: iOS has no install prompt to catch, and Safari may delete the
 * data of a site that goes unused for 7 days, which an installed app is spared. On Home, until
 * it is closed. In Safari only, where its words were tried: other iOS browsers may offer the
 * same since iOS 16.4, see `isIosSafari`.
 */
export function InstallHint() {
  const { t } = useTranslation();
  const [shown, setShown] = useState(
    () => isIosSafari() && !isInstalledApp() && !isInstallHintClosed(),
  );
  if (!shown) {
    return null;
  }
  return (
    <aside
      aria-label={t('install.hint.title', { app: APP_NAME })}
      className="mx-auto flex w-full max-w-xl items-start gap-3 bg-muted px-4 py-3 md:rounded-xl"
    >
      <ShareIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <p className="min-w-0 flex-1 text-sm">
        <span className="block font-semibold">{t('install.hint.title', { app: APP_NAME })}</span>
        <Trans
          t={t}
          i18nKey="install.hint.steps"
          components={{ strong: <strong className="font-semibold" /> }}
        />
      </p>
      <Button
        variant="ghost"
        size="icon"
        className="-mt-1.5 -mr-2 size-11 shrink-0"
        aria-label={t('install.hint.close')}
        onClick={() => {
          closeInstallHint();
          setShown(false);
        }}
      >
        <XIcon className="size-5" aria-hidden />
      </Button>
    </aside>
  );
}

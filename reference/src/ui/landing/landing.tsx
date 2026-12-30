import { useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { installPrompt } from '../../install-prompt';
import { BigButton } from '../big-button';
import { APP_NAME } from '../const/app-name';
import { REDUCED_MOTION } from '../const/media';
import { deviceOf } from '../util/device';
import { LandingInstall } from './landing-install';

/**
 * The page a first-time user sees before the app: what it is, a way in, and how to install it.
 * It saves nothing itself (see `FirstVisit`). The default export of its own chunk.
 */
export default function Landing({ onStart }: { onStart(): void }) {
  const { t } = useTranslation();
  const [device] = useState(() => deviceOf());
  const { canAsk, installed } = useSyncExternalStore(installPrompt.subscribe, installPrompt.read);
  const install = useRef<HTMLHeadingElement>(null);
  const goToInstall = () => {
    install.current?.focus({ preventScroll: true });
    // a glide down the page is motion too: with Reduce Motion on, jump there
    const reduced = window.matchMedia(REDUCED_MOTION).matches;
    install.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  };
  return (
    <main className="flex flex-col px-5 text-[1.0625rem]/normal">
      {/* svh: as tall as the screen with the browser's bars showing, so the buttons are in view at once */}
      <section className="mx-auto flex min-h-svh w-full max-w-xl flex-col items-center justify-center gap-5 py-[max(2rem,env(safe-area-inset-top))] text-center">
        {/* width and height, so the text below doesn't jump when the picture arrives */}
        <img
          src="/pwa-192x192.png"
          width={192}
          height={192}
          alt=""
          className="size-24 rounded-3xl shadow-lg ring-1 ring-border"
        />
        <h1 className="font-heading text-4xl font-semibold text-balance">{APP_NAME}</h1>
        <p className="text-balance text-muted-foreground">{t('landing.lead')}</p>
        <BigButton className="mt-2" onClick={onStart}>
          {t('landing.start')}
        </BigButton>
        {!installed && (
          <Button variant="link" className="h-11 text-base" onClick={goToInstall}>
            {t('landing.install.title')}
          </Button>
        )}
        <p className="text-sm text-muted-foreground">{t('landing.note')}</p>
      </section>
      {!installed && (
        <section className="pt-4 pb-[max(3rem,calc(env(safe-area-inset-bottom)+2rem))]">
          <LandingInstall ref={install} device={device} canAsk={canAsk} />
        </section>
      )}
    </main>
  );
}

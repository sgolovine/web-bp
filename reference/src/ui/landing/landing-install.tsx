import { ShareIcon } from 'lucide-react';
import type { ReactNode, Ref } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { installPrompt } from '../../install-prompt';
import { BigButton } from '../big-button';
import type { Device } from '../types/device';
import { DEVICES, INSTALL_WORDS } from './const/install';

/** The name of Safari's Share button, with the icon to look for. */
function ShareWord({ children }: { children?: ReactNode }) {
  return (
    <strong className="font-semibold whitespace-nowrap">
      {children}{' '}
      <ShareIcon className="inline size-[1.15em] align-[-0.2em] text-primary" aria-hidden />
    </strong>
  );
}

/** How to install on a device by hand. */
function Steps({ device }: { device: Device }) {
  const { t } = useTranslation();
  const strong = <strong className="font-semibold" />;
  return (
    <>
      <p className="leading-7">
        <Trans
          t={t}
          i18nKey={INSTALL_WORDS[device].steps}
          components={{ strong, share: <ShareWord /> }}
        />
      </p>
      {/* An installed app on iOS has a storage of its own: what was saved in Safari is not there. */}
      {device === 'ios' && (
        <p className="mt-2.5 rounded-r-lg border-l-3 border-primary bg-primary/10 px-3.5 py-2.5">
          <Trans
            t={t}
            i18nKey="landing.install.ios.first"
            components={{ strong: <strong className="font-semibold" /> }}
          />
        </p>
      )}
    </>
  );
}

/**
 * Installing the app, in plain words: "install it as an app", never "PWA". A browser that
 * offers to do it gets a button; otherwise the steps of the device in hand are open. The other
 * devices' steps are folded away below.
 */
export function LandingInstall({
  ref,
  device,
  canAsk,
}: {
  /** The heading, where the hero's link goes. */
  ref: Ref<HTMLHeadingElement>;
  device: Device;
  canAsk: boolean;
}) {
  const { t } = useTranslation();
  const folded = canAsk ? DEVICES : DEVICES.filter((each) => each !== device);
  return (
    <div className="mx-auto w-full max-w-xl">
      <h2
        ref={ref}
        tabIndex={-1}
        className="scroll-mt-12 font-heading text-2xl font-semibold text-balance outline-none"
      >
        {t('landing.install.title')}
      </h2>
      <p className="mt-2 text-muted-foreground">{t('landing.install.lead')}</p>
      {canAsk ? (
        <BigButton className="mt-5" onClick={installPrompt.ask}>
          {t('landing.install.action')}
        </BigButton>
      ) : (
        <div className="mt-5 border-t pt-4">
          <h3 className="mb-2 font-heading text-lg font-semibold">
            {t(INSTALL_WORDS[device].name)}
          </h3>
          <Steps device={device} />
        </div>
      )}
      <Accordion className="mt-4 border-t">
        {folded.map((each) => (
          <AccordionItem key={each} value={each}>
            <AccordionTrigger className="min-h-12 items-center text-base font-semibold text-muted-foreground aria-expanded:text-foreground">
              {t(INSTALL_WORDS[each].name)}
            </AccordionTrigger>
            <AccordionContent className="pb-4 text-base">
              <Steps device={each} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

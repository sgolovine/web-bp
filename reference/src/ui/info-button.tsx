import { InfoIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ResponsiveSheet } from './responsive-sheet';

/**
 * An info button and the sheet it opens: how something works, a short line for each rule. This
 * is where explanations go, so that no screen has paragraphs above its content.
 */
export function InfoButton({
  title,
  rules,
}: {
  /** The button's name and the sheet's title, such as "How items work". */
  title: string;
  rules: readonly string[];
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="size-11 shrink-0 text-muted-foreground"
        aria-label={title}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <InfoIcon className="size-5" aria-hidden />
      </Button>
      <ResponsiveSheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={t('common.rules')}
      >
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
          {rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </ResponsiveSheet>
    </>
  );
}

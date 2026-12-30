import { EllipsisIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BigButton } from './big-button';
import { Confirm, ConfirmSheet } from './confirm';
import { ConfirmTrigger } from './confirm-trigger';
import { DESKTOP } from './const/media';
import { TAP_TARGET } from './const/tap-target';
import type { ChoiceAction, CommandAction, ScreenAction } from './types/screen-actions';
import { useMediaQuery } from './use-media-query';
import { focusContent } from './util/focus-content';

/**
 * A screen's secondary actions. On phones they are behind one menu button, so the screen stays
 * clear: a row of chips or buttons across the top reads as tabs. From md up there is room, and
 * they sit in the open as a toolbar. Both are drawn from the one `actions` list, so a new
 * action can't be added to one and forgotten in the other.
 */
export function ScreenActions({
  label,
  actions,
}: {
  /** The menu's name, such as "List options". */
  label: string;
  actions: readonly ScreenAction[];
}) {
  const desktop = useMediaQuery(DESKTOP);
  return desktop ? (
    <ActionsToolbar label={label} actions={actions} />
  ) : (
    <ActionsMenu label={label} actions={actions} />
  );
}

/** A command as a button. `row` gives it the look of a menu row. */
function Command({
  action,
  row = false,
  onDone,
}: {
  action: CommandAction;
  row?: boolean;
  /** After it acted: the menu closes. */
  onDone?(): void;
}) {
  const reasonId = useId();
  const disabled = action.disabledNote !== undefined;
  const act = () => {
    action.onAct();
    onDone?.();
  };
  const button = {
    variant: row ? 'ghost' : 'outline',
    className: row ? 'h-14 w-full justify-start gap-3 rounded-none px-4 text-base' : undefined,
    disabled,
    // still reachable, so that a screen reader finds the reason
    focusableWhenDisabled: true,
    'aria-label': action.label,
    'aria-describedby': disabled ? reasonId : undefined,
  } as const;
  const content = (
    <>
      <action.icon className={row ? 'size-5' : undefined} aria-hidden />
      {/* the reason takes the label's place: no line appears under the button to say why */}
      {action.disabledNote ?? action.label}
      {disabled && (
        <span id={reasonId} className="sr-only">
          {action.disabledNote}
        </span>
      )}
    </>
  );
  if (!action.confirm) {
    return (
      <Button {...button} onClick={act}>
        {content}
      </Button>
    );
  }
  return (
    <Confirm>
      <ConfirmTrigger {...button} confirm={action.confirm.id} onAct={act}>
        {content}
      </ConfirmTrigger>
      <ConfirmSheet {...action.confirm} destructive onAct={act} />
    </Confirm>
  );
}

/** A choice as radio rows under its name. The whole row picks. */
function ChoiceRows({ action }: { action: ChoiceAction }) {
  return (
    <section aria-label={action.label} className="border-b">
      <h3 className="px-4 pt-3 pb-1 text-xs font-semibold text-muted-foreground uppercase">
        {action.label}
      </h3>
      <RadioGroup
        aria-label={action.label}
        value={action.value}
        onValueChange={(value) => action.onChoose(String(value))}
        className="gap-0"
      >
        {action.options.map((option) => (
          // biome-ignore lint/a11y/noLabelWithoutControl: the radio inside is the control
          <label
            key={option.value}
            className={`flex min-h-12 cursor-pointer items-center gap-3 px-4 text-base transition-colors hover:bg-accent active:bg-accent ${TAP_TARGET}`}
          >
            <span className="min-w-0 flex-1">{option.label}</span>
            <RadioGroupItem value={option.value} />
          </label>
        ))}
      </RadioGroup>
    </section>
  );
}

/** On phones: one 44px button that opens every action as a sheet of labeled rows. */
function ActionsMenu({ label, actions }: { label: string; actions: readonly ScreenAction[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button variant="outline" size="icon-xl" aria-label={label}>
          <EllipsisIcon className="size-5" aria-hidden />
        </Button>
      </DrawerTrigger>
      <DrawerContent onOpenAutoFocus={focusContent}>
        <DrawerHeader className="pb-2">
          <DrawerTitle className="text-lg font-semibold">{label}</DrawerTitle>
          <DrawerDescription className="sr-only">{t('common.options')}</DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {actions.map((action) =>
            action.kind === 'choice' ? (
              <ChoiceRows key={action.id} action={action} />
            ) : (
              <Command key={action.id} action={action} row onDone={() => setOpen(false)} />
            ),
          )}
        </div>
        <DrawerFooter className="pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <DrawerClose asChild>
            <BigButton variant="outline">{t('common.done')}</BigButton>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

/** From md up: every action in a row. */
function ActionsToolbar({ label, actions }: { label: string; actions: readonly ScreenAction[] }) {
  return (
    // A named group, not `role="toolbar"`: that role promises one tab stop with arrow keys
    // between the controls, which is the UI SDK's `Toolbar`. Two or three controls in a row
    // need neither.
    // biome-ignore lint/a11y/useSemanticElements: a fieldset groups the fields of a form; this is a row of controls
    <div role="group" aria-label={label} className="flex items-center gap-2">
      {actions.map((action) =>
        action.kind === 'choice' ? (
          <Select
            key={action.id}
            items={action.options}
            value={action.value}
            onValueChange={(value) => action.onChoose(String(value))}
          >
            <SelectTrigger aria-label={action.label} className="min-w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {action.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Command key={action.id} action={action} />
        ),
      )}
    </div>
  );
}

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Trash2 } from 'lucide-react';
import type { TunerHostInfo } from '@jellyfin/sdk/lib/generated-client/models';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { PolicySwitch } from '../user/PolicySwitch';
import { tunerName } from './liveTvConfig';

export const FormField = ({
    label,
    description,
    ...props
}: { label: string; description?: string } & ComponentProps<typeof Input>) => {
    const id = useId();
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Input id={id} autoComplete="off" {...props} />
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
    );
};

export const ConfigListRow = ({
    icon,
    title,
    subtitle,
    onEdit,
    actions,
    deleteAction,
}: {
    icon: ReactNode;
    title: string;
    subtitle?: string;
    onEdit: () => void;
    /** Extra buttons shown before edit and delete. */
    actions?: ReactNode;
    deleteAction: ReactNode;
}) => {
    const { t } = useTranslation('admin');
    return (
        <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-full bg-accent/60 text-muted-foreground [&_svg]:size-4">
                {icon}
            </div>
            <button
                type="button"
                onClick={onEdit}
                className="flex flex-col min-w-0 flex-1 text-left rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
                <span className="text-sm font-medium truncate">{title}</span>
                {subtitle && (
                    <span className="text-xs text-muted-foreground truncate">{subtitle}</span>
                )}
            </button>
            {actions}
            <Button
                variant="ghost"
                size="icon-sm"
                className="rounded-full text-muted-foreground"
                aria-label={t('livetv_edit')}
                onClick={onEdit}
            >
                <Pencil />
            </Button>
            {deleteAction}
        </li>
    );
};

export const ConfirmDeleteButton = ({
    title,
    description,
    isPending,
    onConfirm,
}: {
    title: string;
    description: string;
    isPending: boolean;
    /** Called with a callback that closes the dialog. */
    onConfirm: (close: () => void) => void;
}) => {
    const { t } = useTranslation('admin');
    const [open, setOpen] = useState(false);
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-full text-muted-foreground hover:text-destructive"
                    aria-label={t('livetv_delete')}
                >
                    <Trash2 />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline" disabled={isPending}>
                            {t('cancel')}
                        </Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        disabled={isPending}
                        onClick={() => onConfirm(() => setOpen(false))}
                    >
                        {isPending && <Spinner />}
                        {t('livetv_delete')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export const TunerPicker = ({
    tuners,
    enableAll,
    enabled,
    onChange,
}: {
    tuners: TunerHostInfo[];
    enableAll: boolean;
    enabled: string[];
    onChange: (enableAll: boolean, enabled: string[]) => void;
}) => {
    const { t } = useTranslation('admin');
    const idPrefix = useId();
    return (
        <div className="flex flex-col gap-3">
            <PolicySwitch
                label={t('livetv_opt_all_tuners')}
                description={t('livetv_opt_all_tuners_description')}
                checked={enableAll}
                onCheckedChange={(all) => onChange(all, enabled)}
            />
            {!enableAll &&
                (tuners.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t('livetv_no_tuners_to_pick')}</p>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {tuners
                            .filter((tuner) => tuner.Id)
                            .map((tuner) => {
                                const id = `${idPrefix}-${tuner.Id}`;
                                return (
                                    <li key={tuner.Id} className="flex items-center gap-2">
                                        <Checkbox
                                            id={id}
                                            checked={enabled.includes(tuner.Id!)}
                                            onCheckedChange={(checked) =>
                                                onChange(
                                                    false,
                                                    checked
                                                        ? [...enabled, tuner.Id!]
                                                        : enabled.filter((x) => x !== tuner.Id)
                                                )
                                            }
                                        />
                                        <Label htmlFor={id} className="font-normal truncate">
                                            {tunerName(tuner)}
                                        </Label>
                                    </li>
                                );
                            })}
                    </ul>
                ))}
        </div>
    );
};

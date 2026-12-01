import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Power, RefreshCw, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useRestartServer, useScanAllLibraries, useShutdownServer } from '@pelagica/core';
import { Button } from '@/components/ui/button';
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
import { Spinner } from '@/components/ui/spinner';

interface ConfirmActionButtonProps {
    icon: ReactNode;
    label: string;
    title: string;
    description: string;
    confirmLabel: string;
    isPending: boolean;
    onConfirm: (close: () => void) => void;
}

const ConfirmActionButton = ({
    icon,
    label,
    title,
    description,
    confirmLabel,
    isPending,
    onConfirm,
}: ConfirmActionButtonProps) => {
    const { t } = useTranslation('admin');
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    {icon}
                    {label}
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
                        {confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export const ServerActions = () => {
    const { t } = useTranslation('admin');
    const scan = useScanAllLibraries();
    const restart = useRestartServer();
    const shutdown = useShutdownServer();

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Button
                variant="outline"
                size="sm"
                disabled={scan.isPending}
                onClick={() =>
                    scan.mutate(undefined, {
                        onSuccess: () => toast.success(t('scan_started')),
                        onError: () => toast.error(t('scan_failed')),
                    })
                }
            >
                {scan.isPending ? <Spinner /> : <RefreshCw />}
                {t('scan_all_libraries')}
            </Button>

            <ConfirmActionButton
                icon={<RotateCcw />}
                label={t('restart')}
                title={t('restart_confirm_title')}
                description={t('restart_confirm_description')}
                confirmLabel={t('restart')}
                isPending={restart.isPending}
                onConfirm={(close) =>
                    restart.mutate(undefined, {
                        onSuccess: () => {
                            close();
                            toast.success(t('restart_started'));
                        },
                        onError: () => toast.error(t('restart_failed')),
                    })
                }
            />

            <ConfirmActionButton
                icon={<Power />}
                label={t('shutdown')}
                title={t('shutdown_confirm_title')}
                description={t('shutdown_confirm_description')}
                confirmLabel={t('shutdown')}
                isPending={shutdown.isPending}
                onConfirm={(close) =>
                    shutdown.mutate(undefined, {
                        onSuccess: () => {
                            close();
                            toast.success(t('shutdown_started'));
                        },
                        onError: () => toast.error(t('shutdown_failed')),
                    })
                }
            />
        </div>
    );
};

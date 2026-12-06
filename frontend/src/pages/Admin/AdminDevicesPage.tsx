import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, Users } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import type { DeviceInfoDto } from '@jellyfin/sdk/lib/generated-client/models';
import {
    formatRelativeTime,
    getDeviceId,
    useCurrentUser,
    useDeleteDevice,
    useDevices,
} from '@pelagica/core';
import { Badge } from '@/components/ui/badge';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { DeviceIcon } from './components/DeviceIcon';
import { UserFilterSelect } from './components/UserFilterSelect';

const ALL = 'all';

const deviceName = (device: DeviceInfoDto) => device.CustomName || device.Name || '';

const DevicesSkeleton = ({ rows = 8 }: { rows?: number }) => (
    <ul className="flex flex-col divide-y divide-border">
        {Array.from({ length: rows }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                <div className="flex flex-col flex-1 min-w-0">
                    <div className="h-5 flex items-center">
                        <Skeleton className="h-3.5 w-40 max-w-3/5" />
                    </div>
                    <div className="h-4 flex items-center">
                        <Skeleton className="h-3 w-28 max-w-2/5" />
                    </div>
                    <div className="h-4 flex items-center">
                        <Skeleton className="h-3 w-36 max-w-1/2" />
                    </div>
                </div>
                <Skeleton className="size-8 rounded-full shrink-0" />
            </li>
        ))}
    </ul>
);

const DeleteDeviceButton = ({ device }: { device: DeviceInfoDto }) => {
    const { t } = useTranslation('admin');
    const [open, setOpen] = useState(false);
    const { mutate, isPending } = useDeleteDevice();

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-full text-muted-foreground hover:text-destructive"
                    aria-label={t('device_delete')}
                >
                    <Trash2 />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('device_delete_confirm_title')}</DialogTitle>
                    <DialogDescription>
                        {t('device_delete_confirm_description', { name: deviceName(device) })}
                    </DialogDescription>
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
                        onClick={() =>
                            mutate(device.Id!, {
                                onSuccess: () => {
                                    setOpen(false);
                                    toast.success(t('device_deleted'));
                                },
                                onError: () => toast.error(t('device_delete_failed')),
                            })
                        }
                    >
                        {isPending && <Spinner />}
                        {t('device_delete')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const AdminDevicesPage = () => {
    const { t, i18n } = useTranslation('admin');
    const [searchParams, setSearchParams] = useSearchParams();
    const filter = searchParams.get('user') ?? ALL;
    const { data: devices, isLoading, isError } = useDevices();
    const setFilter = (value: string) =>
        setSearchParams(value === ALL ? {} : { user: value }, { replace: true });
    const currentDeviceId = getDeviceId();
    const { data: currentUser } = useCurrentUser();

    const sorted = useMemo(
        () =>
            (devices ?? [])
                .filter((device) => filter === ALL || device.LastUserId === filter)
                .sort(
                    (a, b) =>
                        new Date(b.DateLastActivity ?? 0).getTime() -
                        new Date(a.DateLastActivity ?? 0).getTime()
                ),
        [devices, filter]
    );

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-2xl font-semibold">{t('devices')}</h1>
                <UserFilterSelect
                    value={filter}
                    onValueChange={setFilter}
                    options={[{ value: ALL, label: t('devices_filter_all'), icon: Users }]}
                />
            </div>

            <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-4">
                {isLoading && <DevicesSkeleton />}

                {isError && <p className="text-sm text-muted-foreground">{t('devices_error')}</p>}

                {devices && sorted.length === 0 && (
                    <p className="text-sm text-muted-foreground">{t('devices_empty')}</p>
                )}

                {sorted.length > 0 && (
                    <ul className="flex flex-col divide-y divide-border">
                        {sorted.map((device) => {
                            // One device can have multiple users logged in
                            const isThisInstall = device.Id === currentDeviceId;
                            const isCurrent =
                                isThisInstall && device.LastUserId === currentUser?.Id;
                            return (
                                <li
                                    key={`${device.Id}-${device.LastUserId}`}
                                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-full bg-accent/60 text-muted-foreground">
                                        <DeviceIcon device={device} />
                                    </div>
                                    <div className="flex flex-col min-w-0 flex-1">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="text-sm font-medium truncate">
                                                {deviceName(device)}
                                            </span>
                                            {isCurrent && (
                                                <Badge variant="secondary" className="shrink-0">
                                                    {t('device_current')}
                                                </Badge>
                                            )}
                                        </div>
                                        <span className="text-xs text-muted-foreground truncate">
                                            {[device.AppName, device.AppVersion]
                                                .filter(Boolean)
                                                .join(' ')}
                                        </span>
                                        <span className="text-xs text-muted-foreground truncate">
                                            {[
                                                device.LastUserName,
                                                device.DateLastActivity &&
                                                    formatRelativeTime(
                                                        device.DateLastActivity,
                                                        i18n.language
                                                    ),
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </span>
                                    </div>
                                    {!isThisInstall && device.Id && (
                                        <DeleteDeviceButton device={device} />
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>
        </div>
    );
};

export default AdminDevicesPage;

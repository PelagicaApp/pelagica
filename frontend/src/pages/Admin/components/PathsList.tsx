import type { FolderStorageDto, SystemStorageDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useTranslation } from 'react-i18next';
import { useSystemStorage } from '@pelagica/core';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const FOLDERS: { key: Exclude<keyof SystemStorageDto, 'Libraries'>; labelKey: string }[] = [
    { key: 'ProgramDataFolder', labelKey: 'path_program_data' },
    { key: 'CacheFolder', labelKey: 'path_cache' },
    { key: 'ImageCacheFolder', labelKey: 'path_image_cache' },
    { key: 'InternalMetadataFolder', labelKey: 'path_metadata' },
    { key: 'TranscodingTempFolder', labelKey: 'path_transcode' },
    { key: 'LogFolder', labelKey: 'path_logs' },
    { key: 'WebFolder', labelKey: 'path_web' },
];

const BYTE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'];

const formatBytes = (bytes: number, locale: string) => {
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
        value /= 1024;
        unit++;
    }
    return new Intl.NumberFormat(locale, {
        style: 'unit',
        unit: BYTE_UNITS[unit],
        unitDisplay: 'short',
        maximumFractionDigits: value < 10 ? 1 : 0,
    }).format(value);
};

const FolderRow = ({ label, folder }: { label: string; folder: FolderStorageDto }) => {
    const { t, i18n } = useTranslation('admin');
    const free = folder.FreeSpace ?? 0;
    const used = folder.UsedSpace ?? 0;
    const total = free + used;
    const percent = total > 0 ? (used / total) * 100 : 0;

    return (
        <li className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">{label}</span>
            <div className="flex items-baseline justify-between gap-2">
                <span
                    className="text-xs text-muted-foreground font-mono truncate"
                    title={folder.Path}
                >
                    {folder.Path}
                </span>
                {total > 0 && (
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {t('path_free_of_total', {
                            free: formatBytes(free, i18n.language),
                            total: formatBytes(total, i18n.language),
                        })}
                    </span>
                )}
            </div>
            {total > 0 && (
                <div className="h-1.5 rounded-full bg-accent overflow-hidden">
                    <div
                        className={cn(
                            'h-full rounded-full bg-primary',
                            percent >= 75 && 'bg-amber-500',
                            percent >= 90 && 'bg-destructive'
                        )}
                        style={{ width: `${percent}%` }}
                    />
                </div>
            )}
        </li>
    );
};

export const PathsList = () => {
    const { t } = useTranslation('admin');
    const { data: storage, isLoading, isError } = useSystemStorage();

    return (
        <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-3">
            <h2 className="font-semibold">{t('paths')}</h2>

            {isLoading && (
                <div className="flex flex-col gap-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex flex-col gap-1.5">
                            <Skeleton className="h-3.5 w-1/3" />
                            <Skeleton className="h-3 w-4/5" />
                            <Skeleton className="h-1.5 w-full" />
                        </div>
                    ))}
                </div>
            )}

            {(isError || (!isLoading && !storage)) && (
                <p className="text-sm text-muted-foreground">{t('paths_error')}</p>
            )}

            {storage && (
                <ul className="flex flex-col gap-4">
                    {FOLDERS.map(({ key, labelKey }) =>
                        storage[key] ? (
                            <FolderRow key={key} label={t(labelKey)} folder={storage[key]} />
                        ) : null
                    )}
                </ul>
            )}
        </section>
    );
};

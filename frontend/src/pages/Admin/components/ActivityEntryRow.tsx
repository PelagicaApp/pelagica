import type { ReactNode } from 'react';
import type { ActivityLogEntry } from '@jellyfin/sdk/lib/generated-client/models';
import { useTranslation } from 'react-i18next';
import { CircleAlert, Info, TriangleAlert } from 'lucide-react';
import { getUserProfileImageUrl } from '@pelagica/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 24 * 60 * 60],
    ['month', 30 * 24 * 60 * 60],
    ['week', 7 * 24 * 60 * 60],
    ['day', 24 * 60 * 60],
    ['hour', 60 * 60],
    ['minute', 60],
];

const formatRelative = (date: string, rtf: Intl.RelativeTimeFormat) => {
    const seconds = (new Date(date).getTime() - Date.now()) / 1000;
    for (const [unit, size] of UNITS) {
        if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
    }
    return rtf.format(0, 'minute');
};

const EntryIcon = ({ entry }: { entry: ActivityLogEntry }) => {
    const severity = entry.Severity;

    if (severity === 'Error' || severity === 'Critical')
        return <CircleAlert className="h-4 w-4 text-destructive" />;
    if (severity === 'Warning') return <TriangleAlert className="h-4 w-4 text-amber-500" />;

    if (entry.UserId && entry.UserId !== EMPTY_GUID)
        return (
            <Avatar className="h-8 w-8">
                <AvatarImage src={getUserProfileImageUrl(entry.UserId)} />
                <AvatarFallback className="text-xs">
                    {entry.Name?.charAt(0).toUpperCase()}
                </AvatarFallback>
            </Avatar>
        );

    return <Info className="h-4 w-4 text-muted-foreground" />;
};

export const ActivityEntryRow = ({
    entry,
    children,
}: {
    entry: ActivityLogEntry;
    children?: ReactNode;
}) => {
    const { i18n } = useTranslation('admin');
    const rtf = new Intl.RelativeTimeFormat(i18n.language, { numeric: 'auto' });
    const isError = entry.Severity === 'Error' || entry.Severity === 'Critical';

    return (
        <li className="flex items-start gap-3">
            <div className="h-8 w-8 shrink-0 flex items-center justify-center rounded-full bg-accent/60">
                <EntryIcon entry={entry} />
            </div>
            <div className="flex flex-col min-w-0">
                <span className={cn('text-sm leading-snug', isError && 'text-destructive')}>
                    {entry.Name}
                </span>
                {entry.ShortOverview && (
                    <span className="text-xs text-muted-foreground truncate">
                        {entry.ShortOverview}
                    </span>
                )}
                {entry.Date && (
                    <time
                        dateTime={entry.Date}
                        title={new Date(entry.Date).toLocaleString(i18n.language)}
                        className="text-xs text-muted-foreground"
                    >
                        {formatRelative(entry.Date, rtf)}
                    </time>
                )}
                {children}
            </div>
        </li>
    );
};

export const ActivityRowsSkeleton = ({ rows = 6 }: { rows?: number }) => (
    <div className="flex flex-col gap-3">
        {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <div className="flex flex-col gap-1.5 flex-1">
                    <Skeleton className="h-3.5 w-4/5" />
                    <Skeleton className="h-3 w-1/3" />
                </div>
            </div>
        ))}
    </div>
);

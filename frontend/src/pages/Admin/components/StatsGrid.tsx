import type { ItemCounts } from '@jellyfin/sdk/lib/generated-client/models';
import {
    BookOpen,
    Boxes,
    Clapperboard,
    Disc3,
    Film,
    MicVocal,
    Music,
    Tv,
    Video,
    type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useItemCounts } from '@pelagica/core';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const STATS: { key: keyof ItemCounts; labelKey: string; icon: LucideIcon }[] = [
    { key: 'MovieCount', labelKey: 'stats_movies', icon: Film },
    { key: 'SeriesCount', labelKey: 'stats_series', icon: Tv },
    { key: 'EpisodeCount', labelKey: 'stats_episodes', icon: Clapperboard },
    { key: 'ArtistCount', labelKey: 'stats_artists', icon: MicVocal },
    { key: 'AlbumCount', labelKey: 'stats_albums', icon: Disc3 },
    { key: 'SongCount', labelKey: 'stats_songs', icon: Music },
    { key: 'MusicVideoCount', labelKey: 'stats_music_videos', icon: Video },
    { key: 'BookCount', labelKey: 'stats_books', icon: BookOpen },
    { key: 'BoxSetCount', labelKey: 'stats_collections', icon: Boxes },
];

const boxClass = 'rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-5';
const gridClass = 'grid gap-4 grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]';

export const StatsGrid = () => {
    const { t, i18n } = useTranslation('admin');
    const { data: counts, isLoading, isError } = useItemCounts();
    const formatter = new Intl.NumberFormat(i18n.language);

    if (isLoading)
        return (
            <div className={gridClass}>
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className={cn(boxClass, 'flex flex-col gap-3')}>
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-9 w-16" />
                    </div>
                ))}
            </div>
        );

    if (isError || !counts)
        return <p className="text-sm text-muted-foreground">{t('stats_error')}</p>;

    const visible = STATS.filter(({ key }) => (counts[key] ?? 0) > 0);

    if (visible.length === 0)
        return <p className="text-sm text-muted-foreground">{t('stats_empty')}</p>;

    return (
        <div className={gridClass}>
            {visible.map(({ key, labelKey, icon: Icon }) => (
                <div key={key} className={cn(boxClass, 'flex flex-col gap-2')}>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{t(labelKey)}</span>
                    </div>
                    <span className="text-3xl font-semibold tabular-nums">
                        {formatter.format(counts[key] ?? 0)}
                    </span>
                </div>
            ))}
        </div>
    );
};

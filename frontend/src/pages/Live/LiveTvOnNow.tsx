import { useMemo, useState, type ReactNode } from 'react';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Tv, TriangleAlert } from 'lucide-react';
import { useRecommendedPrograms, type UseRecommendedProgramsOptions } from '@pelagica/core';
import SectionScroller from '@/components/SectionScroller';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
import { buildPlayerUrl } from '@/utils/playerUrl';
import ChannelLogo from './ChannelLogo';
import ProgramCard from './ProgramCard';
import ProgressBar from './ProgressBar';
import { useLiveTvChannelList } from './useLiveTvChannelList';
import { getChannelNumber, getProgramProgress, getRecentChannelIds, useNow } from './liveTvUtils';

const SkeletonCards = () =>
    Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="w-64 lg:w-72 2xl:w-80 shrink-0">
            <Skeleton className="w-full aspect-video rounded-md" />
            <Skeleton className="mt-2 h-4 w-3/4" />
            <Skeleton className="mt-1 h-3 w-1/2" />
        </div>
    ));

const RowTitle = ({ children }: { children: ReactNode }) => (
    <h2 className="text-xl font-bold">{children}</h2>
);

interface ProgramRowProps {
    title: string;
    options: UseRecommendedProgramsOptions;
    now: number;
}

const ProgramRow = ({ title, options, now }: ProgramRowProps) => {
    const { data, isLoading } = useRecommendedPrograms(options);
    // Drop anything that ended since the query was cached
    const programs = useMemo(
        () => (data ?? []).filter((p) => !p.EndDate || new Date(p.EndDate).getTime() > now),
        [data, now]
    );

    if (!isLoading && programs.length === 0) return null;

    return (
        <SectionScroller
            title={<RowTitle>{title}</RowTitle>}
            items={
                isLoading
                    ? SkeletonCards()
                    : programs.map((program) => (
                          <ProgramCard key={program.Id} program={program} now={now} />
                      ))
            }
        />
    );
};

const RecentChannelCard = ({ channel, now }: { channel: BaseItemDto; now: number }) => {
    const program = channel.CurrentProgram;
    const progress = getProgramProgress(program, now);
    return (
        <Link
            to={buildPlayerUrl(channel.Id!, '/live')}
            className="w-56 shrink-0 rounded-lg border bg-card p-3 flex flex-col gap-2 hover:bg-muted transition-colors"
        >
            <div className="flex items-center gap-2">
                <ChannelLogo channelId={channel.Id!} imageTag={channel.ImageTags?.Primary} />
                <div className="min-w-0">
                    <p className="text-sm font-medium line-clamp-1">{channel.Name}</p>
                    {getChannelNumber(channel) && (
                        <p className="text-xs text-muted-foreground tabular-nums">
                            {getChannelNumber(channel)}
                        </p>
                    )}
                </div>
            </div>
            <p className="text-xs text-muted-foreground line-clamp-1 min-h-4">
                {program?.Name ?? ''}
            </p>
            <ProgressBar value={progress ?? 0} className={progress === null ? 'opacity-0' : ''} />
        </Link>
    );
};

const LiveTvOnNow = () => {
    const { t } = useTranslation('live');
    const now = useNow();
    const { channels, totalChannels, isLoading, isError } = useLiveTvChannelList();
    const [recentIds] = useState(getRecentChannelIds);

    const recentChannels = useMemo(() => {
        const byId = new Map(channels.map((c) => [c.Id, c]));
        return recentIds.map((id) => byId.get(id)).filter((c): c is BaseItemDto => Boolean(c));
    }, [channels, recentIds]);

    if (isError) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <TriangleAlert />
                    </EmptyMedia>
                    <EmptyTitle>{t('channels_error_title')}</EmptyTitle>
                    <EmptyDescription>{t('channels_error_description')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    if (!isLoading && totalChannels === 0) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <Tv />
                    </EmptyMedia>
                    <EmptyTitle>{t('no_channels_title')}</EmptyTitle>
                    <EmptyDescription>{t('no_channels_description')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    const upcoming = { isAiring: false, hasAired: false };

    return (
        <div className="flex flex-col gap-8 mt-2">
            {recentChannels.length > 0 && (
                <SectionScroller
                    title={<RowTitle>{t('row_recent_channels')}</RowTitle>}
                    items={recentChannels.map((channel) => (
                        <RecentChannelCard key={channel.Id} channel={channel} now={now} />
                    ))}
                />
            )}
            <ProgramRow title={t('row_on_now')} options={{ isAiring: true }} now={now} />
            <ProgramRow title={t('row_starting_soon')} options={upcoming} now={now} />
            <ProgramRow
                title={t('filter_movies')}
                options={{ hasAired: false, isMovie: true }}
                now={now}
            />
            <ProgramRow
                title={t('filter_sports')}
                options={{ hasAired: false, isSports: true }}
                now={now}
            />
            <ProgramRow
                title={t('filter_news')}
                options={{ hasAired: false, isNews: true }}
                now={now}
            />
            <ProgramRow
                title={t('filter_kids')}
                options={{ hasAired: false, isKids: true }}
                now={now}
            />
        </div>
    );
};

export default LiveTvOnNow;

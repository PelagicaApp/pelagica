import { useMemo } from 'react';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Heart, Play, SearchIcon, TriangleAlert, Tv } from 'lucide-react';
import { useLiveTvProgramWindows, useToggleChannelFavorite } from '@pelagica/core';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
import { cn } from '@/lib/utils';
import { buildPlayerUrl } from '@/utils/playerUrl';
import ChannelLogo from './ChannelLogo';
import ProgramBadges from './ProgramBadges';
import ProgressBar from './ProgressBar';
import { useProgramDetails } from './ProgramDetailsSheet';
import {
    formatRange,
    formatTime,
    getChannelNumber,
    getProgramProgress,
    getWindowStart,
    groupProgramsByChannel,
    PROGRAM_WINDOW_MS,
    useNow,
} from './liveTvUtils';

interface ChannelRowProps {
    channel: BaseItemDto;
    current?: BaseItemDto;
    next?: BaseItemDto;
    now: number;
}

const ChannelRow = ({ channel, current, next, now }: ChannelRowProps) => {
    const { t } = useTranslation('live');
    const navigate = useNavigate();
    const { openProgram } = useProgramDetails();
    const toggleFavorite = useToggleChannelFavorite();
    const isFavorite = channel.UserData?.IsFavorite ?? false;
    const progress = getProgramProgress(current, now);
    const number = getChannelNumber(channel);
    const play = () => navigate(buildPlayerUrl(channel.Id!, '/live'));

    return (
        <div className="group flex items-stretch gap-2 rounded-lg border bg-card/50 hover:bg-muted/50 transition-colors [content-visibility:auto] [contain-intrinsic-size:auto_80px]">
            <button
                type="button"
                onClick={play}
                className="flex items-center gap-3 pl-3 pr-2 py-3 w-56 sm:w-64 shrink-0 text-left cursor-pointer"
            >
                <span className="w-10 shrink-0 text-right text-sm font-semibold tabular-nums text-muted-foreground">
                    {number}
                </span>
                <div className="relative shrink-0">
                    <ChannelLogo
                        channelId={channel.Id!}
                        imageTag={channel.ImageTags?.Primary}
                        className="w-14 h-8"
                    />
                    <span className="absolute inset-0 flex items-center justify-center rounded bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="size-4 text-white fill-white" />
                    </span>
                </div>
                <span className="text-sm font-medium line-clamp-2">{channel.Name}</span>
            </button>

            <button
                type="button"
                disabled={!current}
                onClick={() => current && openProgram(current, channel)}
                className="flex-1 min-w-0 flex flex-col justify-center gap-1 py-3 text-left cursor-pointer disabled:cursor-default"
            >
                {current ? (
                    <>
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm font-medium line-clamp-1">{current.Name}</span>
                            <ProgramBadges program={current} className="shrink-0" />
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="shrink-0 tabular-nums">
                                {formatRange(current.StartDate, current.EndDate)}
                            </span>
                            {progress !== null && (
                                <ProgressBar value={progress} className="max-w-40" />
                            )}
                        </div>
                    </>
                ) : (
                    <span className="text-sm text-muted-foreground">{t('guide_no_data')}</span>
                )}
            </button>

            <button
                type="button"
                disabled={!next}
                onClick={() => next && openProgram(next, channel)}
                className="hidden lg:flex w-64 xl:w-80 shrink-0 flex-col justify-center gap-1 py-3 text-left cursor-pointer disabled:cursor-default border-l pl-4"
            >
                {next && (
                    <>
                        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                            {t('up_next')} · {formatTime(next.StartDate!)}
                        </span>
                        <span className="text-sm line-clamp-1">{next.Name}</span>
                    </>
                )}
            </button>

            <div className="flex items-center pr-2">
                <Button
                    variant="ghost"
                    size="icon"
                    title={isFavorite ? t('unfavorite_channel') : t('favorite_channel')}
                    onClick={() =>
                        toggleFavorite.mutate({ channelId: channel.Id!, favorite: !isFavorite })
                    }
                    className={cn(
                        !isFavorite && 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                    )}
                >
                    <Heart className={cn(isFavorite && 'fill-current text-red-500')} />
                </Button>
            </div>
        </div>
    );
};

interface LiveTvChannelsProps {
    channels: BaseItemDto[];
    totalChannels: number;
    isLoading: boolean;
    isError: boolean;
}

const LiveTvChannels = ({ channels, totalChannels, isLoading, isError }: LiveTvChannelsProps) => {
    const { t } = useTranslation(['live', 'common']);
    const now = useNow();
    const channelIds = useMemo(
        () => channels.map((c) => c.Id).filter((id): id is string => Boolean(id)),
        [channels]
    );

    const currentWindow = getWindowStart(now);
    const windowStarts = useMemo(
        () => [new Date(currentWindow), new Date(currentWindow + PROGRAM_WINDOW_MS)],
        [currentWindow]
    );
    const { programs } = useLiveTvProgramWindows({
        channelIds,
        windowStarts,
        windowMs: PROGRAM_WINDOW_MS,
    });
    const programsByChannel = useMemo(() => groupProgramsByChannel(programs), [programs]);

    if (isLoading) {
        return (
            <div className="flex flex-col gap-2 mt-2">
                {Array.from({ length: 10 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-lg" />
                ))}
            </div>
        );
    }

    if (isError) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <TriangleAlert />
                    </EmptyMedia>
                    <EmptyTitle>{t('live:channels_error_title')}</EmptyTitle>
                    <EmptyDescription>{t('live:channels_error_description')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    if (totalChannels === 0) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <Tv />
                    </EmptyMedia>
                    <EmptyTitle>{t('live:no_channels_title')}</EmptyTitle>
                    <EmptyDescription>{t('live:no_channels_description')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    if (channels.length === 0) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <SearchIcon />
                    </EmptyMedia>
                    <EmptyTitle>{t('live:no_results_title')}</EmptyTitle>
                    <EmptyDescription>{t('live:no_results_description')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    return (
        <div className="flex flex-col gap-2 mt-2">
            {channels.map((channel) => {
                const list = programsByChannel.get(channel.Id!) ?? [];
                const currentIndex = list.findIndex((p) => getProgramProgress(p, now) !== null);
                const current =
                    currentIndex >= 0 ? list[currentIndex] : (channel.CurrentProgram ?? undefined);
                const next =
                    currentIndex >= 0
                        ? list[currentIndex + 1]
                        : list.find((p) => new Date(p.StartDate!).getTime() > now);
                return (
                    <ChannelRow
                        key={channel.Id}
                        channel={channel}
                        current={current}
                        next={next}
                        now={now}
                    />
                );
            })}
        </div>
    );
};

export default LiveTvChannels;

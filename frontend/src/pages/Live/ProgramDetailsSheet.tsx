import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Circle, CircleDot, ImageOff, Play, X } from 'lucide-react';
import {
    useCancelSeriesTimer,
    useCancelTimer,
    useCurrentUser,
    useRecordProgram,
    useRecordSeries,
} from '@pelagica/core';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { buildPlayerUrl } from '@/utils/playerUrl';
import ChannelLogo from './ChannelLogo';
import ProgramBadges from './ProgramBadges';
import ProgressBar from './ProgressBar';
import {
    formatEpisodeInfo,
    formatRange,
    getChannelNumber,
    getMinutesLeft,
    getProgramImage,
    getProgramProgress,
    hasProgramEnded,
    useNow,
} from './liveTvUtils';

interface ProgramDetailsContextValue {
    openProgram: (program: BaseItemDto, channel?: BaseItemDto) => void;
}

const ProgramDetailsContext = createContext<ProgramDetailsContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useProgramDetails() {
    const context = useContext(ProgramDetailsContext);
    if (!context) throw new Error('useProgramDetails must be used inside ProgramDetailsProvider');
    return context;
}

export function ProgramDetailsProvider({ children }: { children: ReactNode }) {
    const [selected, setSelected] = useState<{
        program: BaseItemDto;
        channel?: BaseItemDto;
    } | null>(null);
    const [open, setOpen] = useState(false);

    const openProgram = useCallback((program: BaseItemDto, channel?: BaseItemDto) => {
        setSelected({ program, channel });
        setOpen(true);
    }, []);

    const value = useMemo(() => ({ openProgram }), [openProgram]);

    return (
        <ProgramDetailsContext.Provider value={value}>
            {children}
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetContent className="w-full sm:max-w-md p-0 gap-0 overflow-y-auto">
                    {selected && (
                        <ProgramDetails
                            key={selected.program.Id}
                            program={selected.program}
                            channel={selected.channel}
                        />
                    )}
                </SheetContent>
            </Sheet>
        </ProgramDetailsContext.Provider>
    );
}

function formatDay(date: string): string {
    const d = new Date(date);
    if (d.toDateString() === new Date().toDateString()) return '';
    return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
}

function ProgramDetails({ program, channel }: { program: BaseItemDto; channel?: BaseItemDto }) {
    const { t } = useTranslation(['live', 'common']);
    const now = useNow();
    const { data: user } = useCurrentUser();
    const [imageFailed, setImageFailed] = useState(false);
    const recordProgram = useRecordProgram();
    const recordSeries = useRecordSeries();
    const cancelTimer = useCancelTimer();
    const cancelSeriesTimer = useCancelSeriesTimer();

    const [timerId, setTimerId] = useState(program.TimerId);
    const [seriesTimerId, setSeriesTimerId] = useState(program.SeriesTimerId);

    const canRecord = Boolean(
        user?.Policy?.EnableLiveTvManagement || user?.Policy?.IsAdministrator
    );
    const progress = getProgramProgress(program, now);
    const ended = hasProgramEnded(program, now);
    const minutesLeft = progress !== null ? getMinutesLeft(program, now) : null;
    const image = getProgramImage(program, { maxWidth: 800 });
    const episodeInfo = formatEpisodeInfo(program, t);
    const channelId = program.ChannelId ?? channel?.Id;
    const channelName = channel?.Name ?? program.ChannelName;
    const channelNumber = channel ? getChannelNumber(channel) : undefined;
    const day = program.StartDate ? formatDay(program.StartDate) : '';

    const onError = () => toast.error(t('live:recording_error'));

    const handleRecord = () => {
        if (!program.Id) return;
        if (timerId) {
            cancelTimer.mutate(timerId, {
                onSuccess: () => {
                    setTimerId(null);
                    toast.success(t('live:recording_cancelled'));
                },
                onError,
            });
        } else {
            recordProgram.mutate(program.Id, {
                onSuccess: () => {
                    setTimerId('pending');
                    toast.success(t('live:recording_scheduled'));
                },
                onError,
            });
        }
    };

    const handleRecordSeries = () => {
        if (!program.Id) return;
        if (seriesTimerId) {
            cancelSeriesTimer.mutate(seriesTimerId, {
                onSuccess: () => {
                    setSeriesTimerId(null);
                    toast.success(t('live:series_recording_cancelled'));
                },
                onError,
            });
        } else {
            recordSeries.mutate(program.Id, {
                onSuccess: () => {
                    setSeriesTimerId('pending');
                    toast.success(t('live:series_recording_scheduled'));
                },
                onError,
            });
        }
    };

    const isRecordBusy = recordProgram.isPending || cancelTimer.isPending;
    const isSeriesBusy = recordSeries.isPending || cancelSeriesTimer.isPending;
    const timerIsPending = timerId === 'pending';
    const seriesTimerIsPending = seriesTimerId === 'pending';

    return (
        <>
            <div className="relative w-full aspect-video bg-muted flex items-center justify-center shrink-0">
                {image && !imageFailed ? (
                    <img
                        src={image.url}
                        alt=""
                        className={
                            image.isChannelLogo
                                ? 'w-1/2 h-1/2 object-contain'
                                : 'w-full h-full object-cover'
                        }
                        onError={() => setImageFailed(true)}
                    />
                ) : (
                    <ImageOff className="text-muted-foreground" size={40} />
                )}
                {progress !== null && (
                    <ProgressBar value={progress} className="absolute bottom-0 rounded-none h-1" />
                )}
            </div>
            <SheetHeader className="gap-2 pb-0">
                <ProgramBadges
                    program={{ ...program, TimerId: timerId, SeriesTimerId: seriesTimerId }}
                />
                <SheetTitle className="text-xl leading-tight">{program.Name}</SheetTitle>
                {episodeInfo && <p className="text-sm">{episodeInfo}</p>}
                <SheetDescription className="flex flex-wrap gap-x-2">
                    {day && <span>{day}</span>}
                    <span>{formatRange(program.StartDate, program.EndDate)}</span>
                    {minutesLeft !== null && (
                        <span>· {t('live:minutes_left', { count: minutesLeft })}</span>
                    )}
                </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-4 p-4">
                {channelId && (
                    <div className="flex items-center gap-2 text-sm">
                        <ChannelLogo
                            channelId={channelId}
                            imageTag={channel?.ImageTags?.Primary ?? program.ChannelPrimaryImageTag}
                        />
                        {channelNumber && (
                            <span className="text-muted-foreground tabular-nums">
                                {channelNumber}
                            </span>
                        )}
                        <span className="font-medium">{channelName}</span>
                    </div>
                )}

                {program.Genres && program.Genres.length > 0 && (
                    <p className="text-xs text-muted-foreground">{program.Genres.join(' · ')}</p>
                )}

                {program.Overview && (
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        {program.Overview}
                    </p>
                )}

                <div className="flex flex-col gap-2">
                    {channelId && (
                        <Button asChild>
                            <Link to={buildPlayerUrl(channelId, '/live')}>
                                <Play className="fill-current" />
                                {progress !== null
                                    ? t('live:watch_now')
                                    : t('live:guide_watch_channel')}
                            </Link>
                        </Button>
                    )}
                    {canRecord && !ended && (
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                className="flex-1"
                                onClick={handleRecord}
                                disabled={isRecordBusy || timerIsPending}
                            >
                                {timerId ? <X /> : <Circle className="text-red-500 fill-current" />}
                                {timerId ? t('live:cancel_recording') : t('live:record')}
                            </Button>
                            {program.IsSeries && (
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    onClick={handleRecordSeries}
                                    disabled={isSeriesBusy || seriesTimerIsPending}
                                >
                                    {seriesTimerId ? <X /> : <CircleDot className="text-red-500" />}
                                    {seriesTimerId
                                        ? t('live:cancel_series')
                                        : t('live:record_series')}
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

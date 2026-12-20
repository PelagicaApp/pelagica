import { useState, type ReactNode } from 'react';
import type {
    BaseItemDto,
    SeriesTimerInfoDto,
    TimerInfoDto,
} from '@jellyfin/sdk/lib/generated-client/models';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Circle, Disc3, ImageOff, Play, Repeat, Trash2, X } from 'lucide-react';
import {
    getPrimaryImageUrl,
    useCancelSeriesTimer,
    useCancelTimer,
    useCurrentUser,
    useDeleteRecording,
    useLiveTvRecordings,
    useLiveTvSeriesTimers,
    useLiveTvTimers,
} from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
import { buildPlayerUrl } from '@/utils/playerUrl';
import ChannelLogo from './ChannelLogo';
import { formatRange } from './liveTvUtils';

function formatDate(date?: string | null) {
    if (!date) return '';
    return new Date(date).toLocaleDateString([], {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    });
}

const Section = ({
    title,
    count,
    children,
}: {
    title: string;
    count: number;
    children: ReactNode;
}) => (
    <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold flex items-center gap-2">
            {title}
            <span className="text-sm font-normal text-muted-foreground tabular-nums">{count}</span>
        </h2>
        {children}
    </section>
);

const TimerRow = ({ timer, canManage }: { timer: TimerInfoDto; canManage: boolean }) => {
    const { t } = useTranslation('live');
    const cancelTimer = useCancelTimer();
    const isRecording = timer.Status === 'InProgress';

    return (
        <div className="flex items-center gap-3 rounded-lg border bg-card/50 p-3">
            {timer.ChannelId && (
                <ChannelLogo channelId={timer.ChannelId} imageTag={timer.ChannelPrimaryImageTag} />
            )}
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium line-clamp-1 flex items-center gap-2">
                    {isRecording && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-red-600 dark:text-red-400">
                            <Circle className="size-2.5 fill-current animate-pulse" />
                            {t('recording_now')}
                        </span>
                    )}
                    {timer.Name}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-1">
                    {formatDate(timer.StartDate)} · {formatRange(timer.StartDate, timer.EndDate)}
                    {timer.ChannelName && ` · ${timer.ChannelName}`}
                    {timer.SeriesTimerId && <Repeat className="inline size-3 ml-1.5 -mt-0.5" />}
                </p>
            </div>
            {canManage && (
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={cancelTimer.isPending}
                    onClick={() =>
                        cancelTimer.mutate(timer.Id!, {
                            onSuccess: () => toast.success(t('recording_cancelled')),
                            onError: () => toast.error(t('recording_error')),
                        })
                    }
                >
                    <X />
                    {t('cancel_recording')}
                </Button>
            )}
        </div>
    );
};

const SeriesTimerRow = ({
    timer,
    canManage,
}: {
    timer: SeriesTimerInfoDto;
    canManage: boolean;
}) => {
    const { t } = useTranslation('live');
    const cancelSeriesTimer = useCancelSeriesTimer();

    const details = [
        timer.RecordAnyChannel ? t('series_any_channel') : timer.ChannelName,
        timer.RecordNewOnly ? t('series_new_only') : t('series_all_episodes'),
    ].filter(Boolean);

    return (
        <div className="flex items-center gap-3 rounded-lg border bg-card/50 p-3">
            <div className="flex size-9 items-center justify-center rounded-md bg-muted shrink-0">
                <Repeat className="size-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium line-clamp-1">{timer.Name}</p>
                <p className="text-xs text-muted-foreground line-clamp-1">{details.join(' · ')}</p>
            </div>
            {canManage && (
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={cancelSeriesTimer.isPending}
                    onClick={() =>
                        cancelSeriesTimer.mutate(timer.Id!, {
                            onSuccess: () => toast.success(t('series_recording_cancelled')),
                            onError: () => toast.error(t('recording_error')),
                        })
                    }
                >
                    <X />
                    {t('cancel_series')}
                </Button>
            )}
        </div>
    );
};

const RecordingCard = ({
    recording,
    onDelete,
}: {
    recording: BaseItemDto;
    onDelete?: () => void;
}) => {
    const [imageFailed, setImageFailed] = useState(false);
    const { t } = useTranslation('live');
    const imageTag = recording.ImageTags?.Primary;

    return (
        <div className="group flex flex-col gap-2">
            <Link
                to={buildPlayerUrl(recording.Id!, '/live')}
                className="relative block aspect-video overflow-hidden rounded-md bg-muted"
            >
                {imageTag && !imageFailed ? (
                    <img
                        src={getPrimaryImageUrl(recording.Id!, { maxWidth: 640 }, imageTag)}
                        alt=""
                        loading="lazy"
                        onError={() => setImageFailed(true)}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <ImageOff className="text-muted-foreground" size={32} />
                    </div>
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Play className="size-5 fill-current" />
                    </span>
                </span>
            </Link>
            <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium line-clamp-1">{recording.Name}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                        {[
                            recording.EpisodeTitle,
                            formatDate(recording.StartDate ?? recording.DateCreated),
                            recording.ChannelName,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                </div>
                {onDelete && (
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        title={t('delete_recording')}
                        onClick={onDelete}
                        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                        <Trash2 />
                    </Button>
                )}
            </div>
        </div>
    );
};

const LiveTvRecordings = () => {
    const { t } = useTranslation(['live', 'common']);
    const { data: user } = useCurrentUser();
    const canManage = Boolean(
        user?.Policy?.EnableLiveTvManagement || user?.Policy?.IsAdministrator
    );
    const canDelete = Boolean(user?.Policy?.EnableContentDeletion || user?.Policy?.IsAdministrator);
    const { data: recordings, isLoading: isLoadingRecordings } = useLiveTvRecordings();
    const { data: timers, isLoading: isLoadingTimers } = useLiveTvTimers();
    const { data: seriesTimers, isLoading: isLoadingSeries } = useLiveTvSeriesTimers();
    const deleteRecording = useDeleteRecording();
    const [pendingDelete, setPendingDelete] = useState<BaseItemDto | null>(null);

    if (isLoadingRecordings || isLoadingTimers || isLoadingSeries) {
        return (
            <div className="flex flex-col gap-2 mt-2">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-lg" />
                ))}
            </div>
        );
    }

    const hasAnything =
        (recordings?.length ?? 0) + (timers?.length ?? 0) + (seriesTimers?.length ?? 0) > 0;

    if (!hasAnything) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <Disc3 />
                    </EmptyMedia>
                    <EmptyTitle>{t('live:no_recordings_title')}</EmptyTitle>
                    <EmptyDescription>{t('live:no_recordings_description')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    return (
        <div className="flex flex-col gap-8 mt-2">
            {timers && timers.length > 0 && (
                <Section title={t('live:scheduled')} count={timers.length}>
                    <div className="flex flex-col gap-2">
                        {timers.map((timer) => (
                            <TimerRow key={timer.Id} timer={timer} canManage={canManage} />
                        ))}
                    </div>
                </Section>
            )}

            {seriesTimers && seriesTimers.length > 0 && (
                <Section title={t('live:series_recordings')} count={seriesTimers.length}>
                    <div className="grid gap-2 md:grid-cols-2">
                        {seriesTimers.map((timer) => (
                            <SeriesTimerRow key={timer.Id} timer={timer} canManage={canManage} />
                        ))}
                    </div>
                </Section>
            )}

            {recordings && recordings.length > 0 && (
                <Section title={t('live:recorded')} count={recordings.length}>
                    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                        {recordings.map((recording) => (
                            <RecordingCard
                                key={recording.Id}
                                recording={recording}
                                onDelete={canDelete ? () => setPendingDelete(recording) : undefined}
                            />
                        ))}
                    </div>
                </Section>
            )}

            <Dialog
                open={pendingDelete !== null}
                onOpenChange={(open) => !open && setPendingDelete(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('live:delete_recording')}</DialogTitle>
                        <DialogDescription>
                            {t('live:delete_recording_confirm', { name: pendingDelete?.Name })}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setPendingDelete(null)}>
                            {t('common:cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={deleteRecording.isPending}
                            onClick={() =>
                                pendingDelete?.Id &&
                                deleteRecording.mutate(pendingDelete.Id, {
                                    onSuccess: () => setPendingDelete(null),
                                    onError: () => toast.error(t('live:recording_error')),
                                })
                            }
                        >
                            <Trash2 />
                            {t('common:delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default LiveTvRecordings;

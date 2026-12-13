import { useState, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
    ChevronDown,
    Cpu,
    Info,
    MessageSquare,
    Music,
    Pause,
    Play,
    SkipBack,
    SkipForward,
    Square,
    Film,
} from 'lucide-react';
import type { PlaystateCommand, SessionInfoDto } from '@jellyfin/sdk/lib/generated-client/models';
import {
    formatRelativeTime,
    getDeviceId,
    getUserProfileImageUrl,
    useSendPlaystateCommand,
} from '@pelagica/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { DeviceIcon } from '../components/DeviceIcon';
import { SendMessageDialog } from './SendMessageDialog';
import { StreamDetails } from './StreamDetails';
import {
    canControlPlayback,
    canSendMessage,
    formatClock,
    isAudioItem,
    itemImageUrl,
    itemSubtitle,
    itemTitle,
} from './sessionDisplay';

const PLAY_METHOD_KEYS = {
    DirectPlay: 'session_direct_play',
    DirectStream: 'session_direct_stream',
    Transcode: 'session_transcoding',
} as const;

const ProgressBar = ({
    session,
    onSeek,
}: {
    session: SessionInfoDto;
    onSeek?: (ticks: number) => void;
}) => {
    const { t } = useTranslation('admin');
    const position = session.PlayState?.PositionTicks ?? 0;
    const runtime = session.NowPlayingItem?.RunTimeTicks ?? 0;
    const transcoded = session.TranscodingInfo?.CompletionPercentage;
    if (!runtime) return null;

    const percent = Math.min(100, (position / runtime) * 100);
    const seek = (event: MouseEvent<HTMLButtonElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        onSeek?.(Math.round(ratio * runtime));
    };

    return (
        <div className="flex flex-col gap-1">
            <button
                type="button"
                disabled={!onSeek}
                onClick={seek}
                aria-label={t('session_seek')}
                className="group relative h-1.5 w-full overflow-hidden rounded-full bg-muted enabled:cursor-pointer"
            >
                {transcoded != null && (
                    <div
                        className="absolute inset-y-0 left-0 bg-muted-foreground/30"
                        style={{ width: `${Math.min(100, transcoded)}%` }}
                    />
                )}
                <div
                    className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-1000 ease-linear"
                    style={{ width: `${percent}%` }}
                />
            </button>
            <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
                <span>{formatClock(position)}</span>
                <span>{formatClock(runtime)}</span>
            </div>
        </div>
    );
};

const NowPlaying = ({ session }: { session: SessionInfoDto }) => {
    const { t } = useTranslation('admin');
    const item = session.NowPlayingItem!;
    const image = itemImageUrl(item);
    const audio = isAudioItem(item);
    const method = session.PlayState?.PlayMethod;
    const [imageFailed, setImageFailed] = useState(false);

    return (
        <div className="flex gap-3 min-w-0">
            <div
                className={cn(
                    'shrink-0 overflow-hidden rounded-lg bg-muted flex items-center justify-center text-muted-foreground',
                    audio ? 'size-16' : 'h-16 aspect-video'
                )}
            >
                {image && !imageFailed ? (
                    <img
                        src={image}
                        alt=""
                        className="size-full object-cover"
                        onError={() => setImageFailed(true)}
                    />
                ) : audio ? (
                    <Music className="size-5" />
                ) : (
                    <Film className="size-5" />
                )}
            </div>
            <div className="flex flex-col justify-center min-w-0 flex-1 gap-0.5">
                <Link
                    to={`/item/${item.Id}`}
                    className="text-sm font-medium truncate hover:underline"
                >
                    {itemTitle(item)}
                </Link>
                {itemSubtitle(item) && (
                    <span className="text-xs text-muted-foreground truncate">
                        {itemSubtitle(item)}
                    </span>
                )}
                <div className="flex flex-wrap gap-1.5 mt-1">
                    {method && (
                        <Badge variant={method === 'Transcode' ? 'outline' : 'secondary'}>
                            {method === 'Transcode' && <Cpu />}
                            {t(PLAY_METHOD_KEYS[method])}
                        </Badge>
                    )}
                    {session.PlayState?.IsPaused && (
                        <Badge variant="secondary">{t('session_paused')}</Badge>
                    )}
                </div>
            </div>
        </div>
    );
};

const PlaybackControls = ({ session }: { session: SessionInfoDto }) => {
    const { t } = useTranslation('admin');
    const { mutate, isPending } = useSendPlaystateCommand();
    const paused = session.PlayState?.IsPaused;

    const send = (command: PlaystateCommand) =>
        mutate(
            { sessionId: session.Id!, command },
            { onError: () => toast.error(t('session_command_failed')) }
        );

    const button = (command: PlaystateCommand, label: string, icon: React.ReactNode) => (
        <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full text-muted-foreground"
            aria-label={label}
            title={label}
            disabled={isPending}
            onClick={() => send(command)}
        >
            {icon}
        </Button>
    );

    return (
        <div className="flex items-center gap-0.5">
            {button('PreviousTrack', t('session_previous'), <SkipBack />)}
            {button(
                'PlayPause',
                paused ? t('session_resume') : t('session_pause'),
                paused ? <Play /> : <Pause />
            )}
            {button('NextTrack', t('session_next'), <SkipForward />)}
            <Button
                variant="ghost"
                size="icon-sm"
                className="rounded-full text-muted-foreground hover:text-destructive"
                aria-label={t('session_stop')}
                title={t('session_stop')}
                disabled={isPending}
                onClick={() => send('Stop')}
            >
                <Square />
            </Button>
        </div>
    );
};

export const SessionCard = ({ session }: { session: SessionInfoDto }) => {
    const { t, i18n } = useTranslation('admin');
    const [detailsOpen, setDetailsOpen] = useState(false);
    const { mutate: sendCommand } = useSendPlaystateCommand();
    const item = session.NowPlayingItem;
    const controllable = canControlPlayback(session);
    const isThisDevice = session.DeviceId === getDeviceId();
    const users = [
        session.UserName,
        ...(session.AdditionalUsers ?? []).map((user) => user.UserName),
    ].filter(Boolean);

    const seek =
        controllable && session.PlayState?.CanSeek
            ? (ticks: number) =>
                  sendCommand(
                      { sessionId: session.Id!, command: 'Seek', seekPositionTicks: ticks },
                      { onError: () => toast.error(t('session_command_failed')) }
                  )
            : undefined;

    return (
        <li className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-4 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-full bg-accent/60 text-muted-foreground">
                    <DeviceIcon device={{ Name: session.DeviceName, AppName: session.Client }} />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-medium truncate">{session.DeviceName}</span>
                        {isThisDevice && (
                            <Badge variant="secondary" className="shrink-0">
                                {t('device_current')}
                            </Badge>
                        )}
                    </div>
                    <span className="text-xs text-muted-foreground truncate">
                        {[
                            [session.Client, session.ApplicationVersion].filter(Boolean).join(' '),
                            session.RemoteEndPoint,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </span>
                </div>
                {session.UserId && (
                    <Link
                        to={`/admin/users/${session.UserId}`}
                        className="flex items-center gap-2 min-w-0 rounded-full py-1 pl-1 pr-3 hover:bg-accent/50 transition-colors"
                    >
                        <Avatar className="size-6">
                            <AvatarImage
                                src={getUserProfileImageUrl(
                                    session.UserId,
                                    session.UserPrimaryImageTag
                                )}
                            />
                            <AvatarFallback className="text-[10px]">
                                {session.UserName?.charAt(0).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <span className="text-sm truncate max-w-32">{users.join(', ')}</span>
                    </Link>
                )}
            </div>

            {item ? (
                <div className="flex flex-col gap-3">
                    <NowPlaying session={session} />
                    <ProgressBar session={session} onSeek={seek} />
                </div>
            ) : (
                <p className="text-xs text-muted-foreground">
                    {session.LastActivityDate
                        ? t('session_idle_since', {
                              time: formatRelativeTime(session.LastActivityDate, i18n.language),
                          })
                        : t('session_idle')}
                </p>
            )}

            {(item || canSendMessage(session)) && (
                <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
                    <div className="flex items-center gap-1 -mx-1.5 -mb-1.5">
                        {controllable && <PlaybackControls session={session} />}
                        <div className="flex-1" />
                        {canSendMessage(session) && (
                            <SendMessageDialog sessions={[session]}>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="rounded-full text-muted-foreground"
                                    aria-label={t('session_message_title')}
                                    title={t('session_message_title')}
                                >
                                    <MessageSquare />
                                </Button>
                            </SendMessageDialog>
                        )}
                        {item && (
                            <CollapsibleTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="rounded-full text-muted-foreground"
                                >
                                    <Info />
                                    {t('session_stream_info')}
                                    <ChevronDown
                                        className={cn(
                                            'transition-transform',
                                            detailsOpen && 'rotate-180'
                                        )}
                                    />
                                </Button>
                            </CollapsibleTrigger>
                        )}
                    </div>
                    {item && (
                        <CollapsibleContent className="pt-4">
                            <div className="border-t border-border pt-4">
                                <StreamDetails session={session} />
                            </div>
                        </CollapsibleContent>
                    )}
                </Collapsible>
            )}
        </li>
    );
};

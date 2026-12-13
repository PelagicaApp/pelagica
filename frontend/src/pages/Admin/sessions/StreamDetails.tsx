import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import type { SessionInfoDto } from '@jellyfin/sdk/lib/generated-client/models';
import { Badge } from '@/components/ui/badge';
import { HARDWARE_ACCELERATION_LABELS } from '../playback/hardware';
import { formatBitrate, formatCodec, playingStreams } from './sessionDisplay';

const humanize = (value: string) =>
    value
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/ (\w)/g, (_, c: string) => ` ${c.toLowerCase()}`);

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
    <>
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="min-w-0 flex flex-wrap items-center gap-x-1.5 gap-y-1">{children}</dd>
    </>
);

const Change = ({ from, to }: { from?: string | null; to?: string | null }) => (
    <>
        {from && <span className="truncate">{from}</span>}
        {from && to && <ArrowRight className="size-3 shrink-0 text-muted-foreground" />}
        {to && <span className="truncate">{to}</span>}
    </>
);

export const StreamDetails = ({ session }: { session: SessionInfoDto }) => {
    const { t } = useTranslation('admin');
    const item = session.NowPlayingItem;
    const transcoding = session.TranscodingInfo;
    if (!item) return null;

    const { video, audio, subtitle } = playingStreams(session);
    const isTranscoding = session.PlayState?.PlayMethod === 'Transcode' && !!transcoding;
    const accel = transcoding?.HardwareAccelerationType;
    const reasons = transcoding?.TranscodeReasons ?? [];
    const source = item.MediaSources?.find((s) => s.Id === session.PlayState?.MediaSourceId);
    const sourceContainer = source?.Container ?? item.Container;

    const videoTarget =
        isTranscoding && !transcoding.IsVideoDirect && transcoding.VideoCodec
            ? [
                  formatCodec(transcoding.VideoCodec),
                  transcoding.Width && transcoding.Height
                      ? `${transcoding.Width}×${transcoding.Height}`
                      : null,
              ]
                  .filter(Boolean)
                  .join(' ')
            : null;
    const audioTarget =
        isTranscoding && !transcoding.IsAudioDirect && transcoding.AudioCodec
            ? [
                  formatCodec(transcoding.AudioCodec),
                  transcoding.AudioChannels ? `${transcoding.AudioChannels}ch` : null,
              ]
                  .filter(Boolean)
                  .join(' ')
            : null;

    return (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
            {(sourceContainer || transcoding?.Container) && (
                <Row label={t('session_stream_container')}>
                    <Change
                        from={formatCodec(sourceContainer)}
                        to={
                            isTranscoding && transcoding.Container !== sourceContainer
                                ? formatCodec(transcoding.Container)
                                : null
                        }
                    />
                </Row>
            )}
            {video && (
                <Row label={t('session_stream_video')}>
                    <Change
                        from={video.DisplayTitle ?? formatCodec(video.Codec)}
                        to={videoTarget}
                    />
                </Row>
            )}
            {audio && (
                <Row label={t('session_stream_audio')}>
                    <Change
                        from={audio.DisplayTitle ?? formatCodec(audio.Codec)}
                        to={audioTarget}
                    />
                </Row>
            )}
            {subtitle && (
                <Row label={t('session_stream_subtitle')}>
                    <span className="truncate">{subtitle.DisplayTitle ?? subtitle.Codec}</span>
                </Row>
            )}
            {isTranscoding && transcoding.Bitrate != null && (
                <Row label={t('session_stream_bitrate')}>{formatBitrate(transcoding.Bitrate)}</Row>
            )}
            {isTranscoding && transcoding.Framerate != null && (
                <Row label={t('session_stream_framerate')}>
                    {t('session_stream_fps', { fps: Math.round(transcoding.Framerate) })}
                </Row>
            )}
            {isTranscoding && (
                <Row label={t('session_stream_hardware')}>
                    {accel && accel !== 'none'
                        ? HARDWARE_ACCELERATION_LABELS[accel]
                        : t('session_stream_software')}
                </Row>
            )}
            {isTranscoding && transcoding.CompletionPercentage != null && (
                <Row label={t('session_stream_progress')}>
                    {`${Math.round(transcoding.CompletionPercentage)}%`}
                </Row>
            )}
            {reasons.length > 0 && (
                <Row label={t('session_stream_reasons')}>
                    {reasons.map((reason) => (
                        <Badge key={reason} variant="secondary" className="font-normal">
                            {t(`transcode_reason_${reason}`, { defaultValue: humanize(reason) })}
                        </Badge>
                    ))}
                </Row>
            )}
        </dl>
    );
};

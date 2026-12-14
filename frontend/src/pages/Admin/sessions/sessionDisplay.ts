import type {
    BaseItemDto,
    MediaStream,
    SessionInfoDto,
} from '@jellyfin/sdk/lib/generated-client/models';
import { getBackdropUrl, getPrimaryImageUrl, getThumbUrl } from '@pelagica/core';

const TICKS_PER_SECOND = 10_000_000;

/** 1:02:03 or 2:03 */
export const formatClock = (ticks: number) => {
    const total = Math.max(0, Math.floor(ticks / TICKS_PER_SECOND));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = String(total % 60).padStart(2, '0');
    return hours > 0
        ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
        : `${minutes}:${seconds}`;
};

export const isAudioItem = (item: BaseItemDto) =>
    item.MediaType === 'Audio' || item.Type === 'Audio' || item.Type === 'AudioBook';

export const itemTitle = (item: BaseItemDto) =>
    item.Type === 'Episode' && item.SeriesName ? item.SeriesName : (item.Name ?? '');

export const itemSubtitle = (item: BaseItemDto) => {
    if (item.Type === 'Episode') {
        const number =
            item.ParentIndexNumber != null && item.IndexNumber != null
                ? `S${item.ParentIndexNumber}:E${item.IndexNumber}`
                : null;
        return [number, item.Name].filter(Boolean).join(' · ');
    }
    if (isAudioItem(item)) {
        const artists = item.Artists?.length ? item.Artists.join(', ') : item.AlbumArtist;
        return [artists, item.Album].filter(Boolean).join(' · ');
    }
    return item.ProductionYear ? String(item.ProductionYear) : '';
};

export const itemImageUrl = (item: BaseItemDto) => {
    const size = { fillWidth: 320, fillHeight: isAudioItem(item) ? 320 : 180 };
    if (isAudioItem(item)) {
        if (item.ImageTags?.Primary)
            return getPrimaryImageUrl(item.Id!, size, item.ImageTags.Primary);
        if (item.AlbumId && item.AlbumPrimaryImageTag)
            return getPrimaryImageUrl(item.AlbumId, size, item.AlbumPrimaryImageTag);
        return null;
    }
    if (item.Type === 'Episode' && item.ImageTags?.Primary)
        return getPrimaryImageUrl(item.Id!, size, item.ImageTags.Primary);
    if (item.ImageTags?.Thumb) return getThumbUrl(item.Id!, size, item.ImageTags.Thumb);
    if (item.ParentThumbItemId && item.ParentThumbImageTag)
        return getThumbUrl(item.ParentThumbItemId, size, item.ParentThumbImageTag);
    if (item.BackdropImageTags?.length)
        return getBackdropUrl(item.Id!, size, item.BackdropImageTags[0]);
    if (item.ImageTags?.Primary) return getPrimaryImageUrl(item.Id!, size, item.ImageTags.Primary);
    return null;
};

export const playingStreams = (session: SessionInfoDto) => {
    const streams = session.NowPlayingItem?.MediaStreams ?? [];
    const audioIndex = session.PlayState?.AudioStreamIndex;
    const subtitleIndex = session.PlayState?.SubtitleStreamIndex;
    const byIndex = (index: number | null | undefined, type: MediaStream['Type']) =>
        index != null && index >= 0
            ? streams.find((stream) => stream.Index === index && stream.Type === type)
            : undefined;

    return {
        video: streams.find((stream) => stream.Type === 'Video'),
        audio:
            byIndex(audioIndex, 'Audio') ??
            streams.find((stream) => stream.Type === 'Audio' && stream.IsDefault) ??
            streams.find((stream) => stream.Type === 'Audio'),
        subtitle: byIndex(subtitleIndex, 'Subtitle'),
    };
};

export const formatBitrate = (bitsPerSecond: number) =>
    bitsPerSecond >= 1_000_000
        ? `${(bitsPerSecond / 1_000_000).toFixed(1)} Mbps`
        : `${Math.round(bitsPerSecond / 1000)} kbps`;

export const formatCodec = (codec: string | null | undefined) => codec?.toUpperCase() ?? '';

export const canSendMessage = (session: SessionInfoDto) =>
    !!session.Id && !!session.SupportedCommands?.includes('DisplayMessage');

export const canControlPlayback = (session: SessionInfoDto) =>
    !!session.Id && !!session.NowPlayingItem && !!session.SupportsMediaControl;

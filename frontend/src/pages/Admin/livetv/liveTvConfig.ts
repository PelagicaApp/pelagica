import { useTranslation } from 'react-i18next';
import type {
    ListingsProviderInfo,
    TunerHostInfo,
} from '@jellyfin/sdk/lib/generated-client/models';
import { useTunerHostTypes } from '@pelagica/core';

export const BPS_PER_MBPS = 1_000_000;

export const NEW_TUNER: TunerHostInfo = {
    Type: 'hdhomerun',
    Url: '',
    FriendlyName: '',
    TunerCount: 0,
    ImportFavoritesOnly: false,
    AllowHWTranscoding: false,
    AllowFmp4TranscodingContainer: false,
    AllowStreamSharing: true,
    EnableStreamLooping: false,
    FallbackMaxStreamingBitrate: 30 * BPS_PER_MBPS,
    IgnoreDts: true,
    ReadAtNativeFramerate: false,
};

export const NEW_XMLTV: ListingsProviderInfo = {
    Type: 'xmltv',
    Path: '',
    EnableAllTuners: true,
    EnabledTuners: [],
    NewsCategories: ['news'],
    SportsCategories: ['sports'],
    KidsCategories: ['kids'],
    MovieCategories: ['movie'],
};

export const NEW_SCHEDULES_DIRECT: ListingsProviderInfo = {
    Type: 'SchedulesDirect',
    Username: '',
    EnableAllTuners: true,
    EnabledTuners: [],
};

export const isSchedulesDirect = (provider: ListingsProviderInfo) =>
    provider.Type?.toLowerCase() === 'schedulesdirect';

export const tunerName = (tuner: TunerHostInfo) =>
    tuner.FriendlyName || tuner.DeviceId || tuner.Url || '';

export const parseCount = (raw: string, fallback = 0) => {
    const parsed = Number(raw.trim().replace(',', '.'));
    return raw.trim() !== '' && Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

export const FALLBACK_TUNER_TYPES = [
    { Id: 'hdhomerun', Name: 'HDHomeRun' },
    { Id: 'm3u', Name: 'M3U' },
];

export const useTunerTypeLabel = () => {
    const { t } = useTranslation('admin');
    const { data: types } = useTunerHostTypes();
    return (type?: string | null) => {
        if (type === 'hdhomerun' || type === 'm3u') return t(`livetv_tuner_type_${type}`);
        return types?.find((x) => x.Id === type)?.Name ?? type ?? '';
    };
};

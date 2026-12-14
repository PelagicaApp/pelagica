import { getApi } from '../../api/getApi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getLiveTvApi } from '@jellyfin/sdk/lib/utils/api/live-tv-api';
import { getScheduledTaskApi } from '@jellyfin/sdk/lib/utils/api/scheduled-task-api';
import type {
    ListingsProviderInfo,
    TunerHostInfo,
} from '@jellyfin/sdk/lib/generated-client/models';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';
import { sha1Hex } from '../../utils/sha1';
import { namedConfigKey } from './useServerConfiguration';

function useInvalidateLiveTv() {
    const queryClient = useQueryClient();
    return () => {
        queryClient.invalidateQueries({ queryKey: namedConfigKey('livetv') });
        queryClient.invalidateQueries({ queryKey: ['liveTvChannels'] });
    };
}

export function useTunerHostTypes() {
    return useQuery({
        queryKey: ['admin', 'tunerHostTypes', getServerUrl()],
        queryFn: async () => {
            const response = await getLiveTvApi(getApi()).getTunerHostTypes();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: Infinity,
    });
}

export function useDiscoveredTuners(enabled: boolean) {
    return useQuery({
        queryKey: ['admin', 'discoveredTuners', getServerUrl()],
        queryFn: async () => {
            const response = await getLiveTvApi(getApi()).discoverTuners({
                newDevicesOnly: true,
            });
            return response.data;
        },
        enabled,
        ...getRetryConfig(),
        staleTime: 30 * 1000,
    });
}

export function useSaveTunerHost() {
    const invalidate = useInvalidateLiveTv();
    return useMutation({
        mutationFn: async (tunerHostInfo: TunerHostInfo) => {
            const response = await getLiveTvApi(getApi()).addTunerHost({
                tunerHostInfo,
            });
            return response.data;
        },
        onSettled: invalidate,
    });
}

export function useDeleteTunerHost() {
    const invalidate = useInvalidateLiveTv();
    return useMutation({
        mutationFn: async (id: string) => {
            await getLiveTvApi(getApi()).deleteTunerHost({ id });
        },
        onSettled: invalidate,
    });
}

export interface SaveListingProviderParams {
    info: ListingsProviderInfo;
    /** Plain-text Schedules Direct password */
    password?: string;
    validateLogin?: boolean;
    validateListings?: boolean;
}

export function useSaveListingProvider() {
    const invalidate = useInvalidateLiveTv();
    return useMutation({
        mutationFn: async ({
            info,
            password,
            validateLogin = false,
            validateListings = false,
        }: SaveListingProviderParams) => {
            const response = await getLiveTvApi(getApi()).addListingProvider({
                listingsProviderInfo: info,
                pw: password ? sha1Hex(password) : undefined,
                validateLogin,
                validateListings,
            });
            return response.data;
        },
        onSettled: invalidate,
    });
}

export function useDeleteListingProvider() {
    const invalidate = useInvalidateLiveTv();
    return useMutation({
        mutationFn: async (id: string) => {
            await getLiveTvApi(getApi()).deleteListingProvider({ id });
        },
        onSettled: invalidate,
    });
}

export interface SchedulesDirectCountry {
    fullName: string;
    shortName: string;
    postalCodeExample?: string;
}

export function useSchedulesDirectCountries(enabled: boolean) {
    return useQuery({
        queryKey: ['admin', 'schedulesDirectCountries', getServerUrl()],
        queryFn: async () => {
            // The SDK types this endpoint as a file, but the server returns JSON.
            const response = await getLiveTvApi(getApi()).getSchedulesDirectCountries();
            return response.data as unknown as Record<string, SchedulesDirectCountry[]>;
        },
        enabled,
        ...getRetryConfig(),
        staleTime: Infinity,
    });
}

export interface LineupQuery {
    providerId: string;
    country: string;
    location: string;
}

export function useListingLineups(query: LineupQuery | null) {
    return useQuery({
        queryKey: ['admin', 'listingLineups', getServerUrl(), query],
        queryFn: async () => {
            const response = await getLiveTvApi(getApi()).getLineups({
                id: query!.providerId,
                type: 'SchedulesDirect',
                country: query!.country,
                location: query!.location,
            });
            return response.data;
        },
        enabled: !!query,
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
}

const channelMappingKey = (providerId: string | null) => [
    'admin',
    'channelMappingOptions',
    getServerUrl(),
    providerId,
];

export function useChannelMappingOptions(providerId: string | null) {
    return useQuery({
        queryKey: channelMappingKey(providerId),
        queryFn: async () => {
            const response = await getLiveTvApi(getApi()).getChannelMappingOptions({
                providerId: providerId!,
            });
            return response.data;
        },
        enabled: !!providerId,
        ...getRetryConfig(),
    });
}

export interface SetChannelMappingParams {
    providerId: string;
    tunerChannelId: string;
    providerChannelId: string;
}

export function useSetChannelMapping() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({
            providerId,
            tunerChannelId,
            providerChannelId,
        }: SetChannelMappingParams) => {
            await getLiveTvApi(getApi()).setChannelMapping({
                setChannelMappingDto: {
                    ProviderId: providerId,
                    TunerChannelId: tunerChannelId,
                    ProviderChannelId: providerChannelId,
                },
            });
        },
        onSettled: (_data, _error, { providerId }) => {
            queryClient.invalidateQueries({
                queryKey: channelMappingKey(providerId),
            });
            queryClient.invalidateQueries({ queryKey: namedConfigKey('livetv') });
        },
    });
}

const REFRESH_GUIDE_TASK_KEY = 'RefreshGuide';

export function useRefreshGuide() {
    return useMutation({
        mutationFn: async () => {
            const api = getScheduledTaskApi(getApi());
            const { data: tasks } = await api.getTasks({ isHidden: false });
            const task = tasks.find((t) => t.Key === REFRESH_GUIDE_TASK_KEY);
            if (!task?.Id) throw new Error('Refresh guide task not found');
            await api.startTask({ taskId: task.Id });
        },
    });
}

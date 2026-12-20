import { getApi } from '../api/getApi';
import { useQueries, useQuery } from '@tanstack/react-query';
import { getLiveTvApi } from '@jellyfin/sdk/lib/utils/api/live-tv-api';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { getRetryConfig } from '../utils/authErrorHandler';
import { getUserId } from '../utils/localstorageCredentials';

export interface UseLiveTvProgramsOptions {
    channelIds: string[];
    startDate: Date;
    endDate: Date;
}

const PROGRAM_FIELDS = [ItemFields.Overview, ItemFields.Genres];

async function fetchPrograms(
    channelIds: string[],
    startDate: Date,
    endDate: Date
): Promise<BaseItemDto[]> {
    const liveTvApi = getLiveTvApi(getApi());
    const response = await liveTvApi.getPrograms({
        getProgramsDto: {
            ChannelIds: channelIds,
            UserId: getUserId() || undefined,
            MinEndDate: startDate.toISOString(),
            MaxStartDate: endDate.toISOString(),
            SortBy: ['StartDate'],
            EnableImages: true,
            ImageTypeLimit: 1,
            EnableUserData: false,
            Fields: PROGRAM_FIELDS,
        },
    });
    return response.data.Items || [];
}

function programsQueryKey(channelIds: string[], startDate: Date, endDate: Date) {
    return [
        'liveTvPrograms',
        [...channelIds].sort(),
        startDate.toISOString(),
        endDate.toISOString(),
    ];
}

export function useLiveTvPrograms({
    channelIds,
    startDate,
    endDate,
}: UseLiveTvProgramsOptions): ReturnType<typeof useQuery<BaseItemDto[]>> {
    return useQuery<BaseItemDto[]>({
        queryKey: programsQueryKey(channelIds, startDate, endDate),
        queryFn: () => fetchPrograms(channelIds, startDate, endDate),
        enabled: channelIds.length > 0,
        staleTime: 15 * 60 * 1000,
        gcTime: 60 * 60 * 1000,
        ...getRetryConfig(),
    });
}

export interface UseLiveTvProgramWindowsOptions {
    channelIds: string[];
    windowStarts: Date[];
    windowMs: number;
}

export interface LiveTvProgramWindowsResult {
    programs: BaseItemDto[];
    isLoading: boolean;
    isError: boolean;
}

export function useLiveTvProgramWindows({
    channelIds,
    windowStarts,
    windowMs,
}: UseLiveTvProgramWindowsOptions): LiveTvProgramWindowsResult {
    return useQueries({
        queries: windowStarts.map((start) => {
            const end = new Date(start.getTime() + windowMs);
            return {
                queryKey: programsQueryKey(channelIds, start, end),
                queryFn: () => fetchPrograms(channelIds, start, end),
                enabled: channelIds.length > 0,
                staleTime: 15 * 60 * 1000,
                gcTime: 60 * 60 * 1000,
                ...getRetryConfig(),
            };
        }),
        combine: (results) => {
            const byId = new Map<string, BaseItemDto>();
            for (const result of results) {
                for (const program of result.data ?? []) {
                    if (program.Id) byId.set(program.Id, program);
                }
            }
            return {
                programs: [...byId.values()],
                isLoading: results.some((r) => r.isLoading),
                isError: results.some((r) => r.isError),
            };
        },
    });
}

export interface UseRecommendedProgramsOptions {
    isAiring?: boolean;
    hasAired?: boolean;
    isMovie?: boolean;
    isSeries?: boolean;
    isNews?: boolean;
    isKids?: boolean;
    isSports?: boolean;
    limit?: number;
    enabled?: boolean;
}

export function useRecommendedPrograms(options: UseRecommendedProgramsOptions) {
    const { enabled = true, limit = 24, ...filters } = options;
    return useQuery<BaseItemDto[]>({
        queryKey: ['liveTvRecommendedPrograms', filters, limit],
        queryFn: async () => {
            const liveTvApi = getLiveTvApi(getApi());
            const response = await liveTvApi.getRecommendedPrograms({
                userId: getUserId() || undefined,
                limit,
                ...filters,
                enableImages: true,
                imageTypeLimit: 1,
                enableUserData: false,
                fields: [...PROGRAM_FIELDS, ItemFields.ChannelInfo],
            });
            return response.data.Items || [];
        },
        enabled,
        staleTime: 2 * 60 * 1000,
        refetchInterval: 5 * 60 * 1000,
        ...getRetryConfig(),
    });
}

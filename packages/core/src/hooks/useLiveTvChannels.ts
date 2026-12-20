import { getApi } from '../api/getApi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getLiveTvApi } from '@jellyfin/sdk/lib/utils/api/live-tv-api';
import { getUserDataApi } from '@jellyfin/sdk/lib/utils/api/user-data-api';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { getRetryConfig } from '../utils/authErrorHandler';
import { getUserId } from '../utils/localstorageCredentials';

export type UseLiveTvChannelsOptions = {
    limit?: number;
    startIndex?: number;
    isFavorite?: boolean;
    isMovie?: boolean;
    isSeries?: boolean;
    isNews?: boolean;
    isKids?: boolean;
    isSports?: boolean;
};

export type LiveTvChannelFilterOptions = Omit<UseLiveTvChannelsOptions, 'limit' | 'startIndex'>;

export interface LiveTvChannelsResponse {
    items: Array<BaseItemDto>;
    totalCount: number;
}

export function useLiveTvChannels(
    options?: UseLiveTvChannelsOptions
): ReturnType<typeof useQuery<LiveTvChannelsResponse>> {
    return useQuery<LiveTvChannelsResponse>({
        queryKey: [
            'liveTvChannels',
            options?.startIndex,
            options?.limit,
            options?.isFavorite,
            options?.isMovie,
            options?.isSeries,
            options?.isNews,
            options?.isKids,
            options?.isSports,
        ],
        queryFn: async (): Promise<LiveTvChannelsResponse> => {
            const api = getApi();
            const liveTvApi = getLiveTvApi(api);
            const response = await liveTvApi.getLiveTvChannels({
                userId: getUserId() || undefined,
                startIndex: options?.startIndex ?? 0,
                limit: options?.limit ?? 100,
                isFavorite: options?.isFavorite,
                isMovie: options?.isMovie,
                isSeries: options?.isSeries,
                isNews: options?.isNews,
                isKids: options?.isKids,
                isSports: options?.isSports,
                enableImages: true,
                enableUserData: true,
                addCurrentProgram: true,
                sortBy: ['Name'],
            });
            return {
                items: response.data.Items || [],
                totalCount: response.data.TotalRecordCount || 0,
            };
        },
        ...getRetryConfig(),
    });
}

const ALL_CHANNELS_PAGE_SIZE = 500;

export function useAllLiveTvChannels(
    filters?: LiveTvChannelFilterOptions,
    { enabled = true }: { enabled?: boolean } = {}
): ReturnType<typeof useQuery<LiveTvChannelsResponse>> {
    return useQuery<LiveTvChannelsResponse>({
        queryKey: [
            'liveTvChannels',
            'all',
            filters?.isFavorite,
            filters?.isMovie,
            filters?.isSeries,
            filters?.isNews,
            filters?.isKids,
            filters?.isSports,
        ],
        queryFn: async (): Promise<LiveTvChannelsResponse> => {
            const liveTvApi = getLiveTvApi(getApi());
            const items: BaseItemDto[] = [];
            let totalCount = 0;
            do {
                const response = await liveTvApi.getLiveTvChannels({
                    userId: getUserId() || undefined,
                    startIndex: items.length,
                    limit: ALL_CHANNELS_PAGE_SIZE,
                    isFavorite: filters?.isFavorite,
                    isMovie: filters?.isMovie,
                    isSeries: filters?.isSeries,
                    isNews: filters?.isNews,
                    isKids: filters?.isKids,
                    isSports: filters?.isSports,
                    enableImages: true,
                    enableUserData: true,
                    addCurrentProgram: true,
                });
                const page = response.data.Items || [];
                totalCount = response.data.TotalRecordCount || 0;
                items.push(...page);
                if (page.length === 0) break;
            } while (items.length < totalCount);
            return { items, totalCount };
        },
        enabled,
        staleTime: 60 * 1000,
        refetchInterval: 5 * 60 * 1000,
        ...getRetryConfig(),
    });
}

export function useToggleChannelFavorite() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ channelId, favorite }: { channelId: string; favorite: boolean }) => {
            const userDataApi = getUserDataApi(getApi());
            if (favorite) {
                await userDataApi.markFavoriteItem({ itemId: channelId });
            } else {
                await userDataApi.unmarkFavoriteItem({ itemId: channelId });
            }
            return { channelId, favorite };
        },
        onMutate: async ({ channelId, favorite }) => {
            await queryClient.cancelQueries({ queryKey: ['liveTvChannels'] });
            const previous = queryClient.getQueriesData<LiveTvChannelsResponse>({
                queryKey: ['liveTvChannels'],
            });
            queryClient.setQueriesData<LiveTvChannelsResponse>(
                { queryKey: ['liveTvChannels'] },
                (old) =>
                    old && {
                        ...old,
                        items: old.items.map((item) =>
                            item.Id === channelId
                                ? {
                                      ...item,
                                      UserData: {
                                          ...item.UserData,
                                          IsFavorite: favorite,
                                      } as BaseItemDto['UserData'],
                                  }
                                : item
                        ),
                    }
            );
            return { previous };
        },
        onError: (_error, _vars, context) => {
            for (const [key, data] of context?.previous ?? []) {
                queryClient.setQueryData(key, data);
            }
        },
        onSettled: (_data, _error, { channelId }) => {
            queryClient.invalidateQueries({ queryKey: ['liveTvChannels'] });
            queryClient.invalidateQueries({ queryKey: ['userLibraryItem', channelId] });
        },
    });
}

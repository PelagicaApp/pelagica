import { getApi } from '../../api/getApi';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

const CHUNK_SIZE = 50;

export function useItemSeries(itemIds: string[]) {
    const ids = [...new Set(itemIds)].sort();

    return useQuery({
        queryKey: ['admin', 'itemSeries', getServerUrl(), ids],
        queryFn: async () => {
            const libraryApi = getLibraryApi(getApi());
            const chunks: string[][] = [];
            for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
                chunks.push(ids.slice(i, i + CHUNK_SIZE));
            }

            const responses = await Promise.all(
                chunks.map((chunk) =>
                    libraryApi.getItems({
                        ids: chunk,
                        enableImages: false,
                        enableUserData: false,
                    })
                )
            );

            const seriesByItem: Record<string, string> = {};
            for (const response of responses) {
                for (const item of response.data.Items ?? []) {
                    if (item.Id && item.SeriesId) seriesByItem[item.Id] = item.SeriesId;
                }
            }
            return seriesByItem;
        },
        enabled: ids.length > 0,
        placeholderData: keepPreviousData,
        ...getRetryConfig(),
        staleTime: 10 * 60 * 1000,
    });
}

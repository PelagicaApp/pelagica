import { getApi } from '../../api/getApi';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import type { SystemApiGetLogEntriesRequest } from '@jellyfin/sdk/lib/generated-client/api/system-api';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

export function useActivityLog(params: SystemApiGetLogEntriesRequest = { limit: 20 }) {
    return useQuery({
        queryKey: ['admin', 'activityLog', getServerUrl(), params],
        queryFn: async () => {
            const response = await getSystemApi(getApi()).getLogEntries(params);
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: 30 * 1000,
        refetchInterval: 30 * 1000,
    });
}

export function useInfiniteActivityLog(
    params: Omit<SystemApiGetLogEntriesRequest, 'startIndex' | 'limit'> = {},
    pageSize = 100
) {
    return useInfiniteQuery({
        queryKey: ['admin', 'activityLog', getServerUrl(), 'infinite', params, pageSize],
        queryFn: async ({ pageParam }) => {
            const response = await getSystemApi(getApi()).getLogEntries({
                ...params,
                startIndex: pageParam,
                limit: pageSize,
            });
            return response.data;
        },
        initialPageParam: 0,
        getNextPageParam: (lastPage, _pages, lastPageParam) => {
            const next = lastPageParam + pageSize;
            return next < (lastPage.TotalRecordCount ?? 0) ? next : undefined;
        },
        ...getRetryConfig(),
        staleTime: 30 * 1000,
    });
}

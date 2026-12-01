import { getApi } from '../../api/getApi';
import { useQuery } from '@tanstack/react-query';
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

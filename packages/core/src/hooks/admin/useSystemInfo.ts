import { getApi } from '../../api/getApi';
import { useQuery } from '@tanstack/react-query';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

export function useSystemInfo() {
    return useQuery({
        queryKey: ['admin', 'systemInfo', getServerUrl()],
        queryFn: async () => {
            const response = await getSystemApi(getApi()).getSystemInfo();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: 60 * 1000,
    });
}

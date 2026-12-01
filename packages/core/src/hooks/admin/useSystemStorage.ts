import { getApi } from '../../api/getApi';
import { useQuery } from '@tanstack/react-query';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

export function useSystemStorage() {
    return useQuery({
        queryKey: ['admin', 'systemStorage', getServerUrl()],
        queryFn: async () => {
            const response = await getSystemApi(getApi()).getSystemStorage();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: 5 * 60 * 1000,
    });
}

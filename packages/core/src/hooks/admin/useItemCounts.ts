import { getApi } from '../../api/getApi';
import { useQuery } from '@tanstack/react-query';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

export function useItemCounts() {
    return useQuery({
        queryKey: ['admin', 'itemCounts', getServerUrl()],
        queryFn: async () => {
            const response = await getLibraryApi(getApi()).getItemCounts();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: 5 * 60 * 1000,
    });
}

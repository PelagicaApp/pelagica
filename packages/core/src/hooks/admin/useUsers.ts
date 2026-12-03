import { getApi } from '../../api/getApi';
import { useQuery } from '@tanstack/react-query';
import { getUserApi } from '@jellyfin/sdk/lib/utils/api/user-api';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

export function useUsers() {
    return useQuery({
        queryKey: ['admin', 'users', getServerUrl()],
        queryFn: async () => {
            const response = await getUserApi(getApi()).getUsers();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: 5 * 60 * 1000,
    });
}

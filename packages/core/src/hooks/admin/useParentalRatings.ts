import { getApi } from '../../api/getApi';
import { useQuery } from '@tanstack/react-query';
import { getLocalizationApi } from '@jellyfin/sdk/lib/utils/api/localization-api';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

export function useParentalRatings() {
    return useQuery({
        queryKey: ['admin', 'parentalRatings', getServerUrl()],
        queryFn: async () => {
            const response = await getLocalizationApi(getApi()).getParentalRatings();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: Infinity,
    });
}

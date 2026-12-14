import { getApi } from '../../api/getApi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getDeviceApi } from '@jellyfin/sdk/lib/utils/api/device-api';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

export function useDevices(userId?: string) {
    return useQuery({
        queryKey: ['admin', 'devices', getServerUrl(), userId],
        queryFn: async () => {
            const response = await getDeviceApi(getApi()).getDevices({ userId });
            return response.data.Items ?? [];
        },
        ...getRetryConfig(),
        staleTime: 30 * 1000,
    });
}

export function useDeleteDevice() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (deviceId: string) => {
            await getDeviceApi(getApi()).deleteDevice({ id: [deviceId] });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin', 'devices'] });
        },
    });
}

import { getApi } from '../../api/getApi';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';

export function useScanAllLibraries() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async () => {
            await getLibraryApi(getApi()).refreshLibrary();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin', 'activityLog'] });
        },
    });
}

export function useRestartServer() {
    return useMutation({
        mutationFn: async () => {
            await getSystemApi(getApi()).restartApplication();
        },
    });
}

export function useShutdownServer() {
    return useMutation({
        mutationFn: async () => {
            await getSystemApi(getApi()).shutdownApplication();
        },
    });
}

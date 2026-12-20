import { getApi } from '../api/getApi';
import { useQuery } from '@tanstack/react-query';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import type { BaseItemDto, ExtraType } from '@jellyfin/sdk/lib/generated-client/models';
import { getRetryConfig } from '../utils/authErrorHandler';
import { getUserId } from '../utils/localstorageCredentials';

const EXTRA_TYPE_ORDER: ExtraType[] = [
    'BehindTheScenes',
    'Featurette',
    'Interview',
    'DeletedScene',
    'Scene',
    'Clip',
    'Short',
    'Sample',
    'Unknown',
];

function extraTypeRank(type: ExtraType | null | undefined): number {
    const index = type ? EXTRA_TYPE_ORDER.indexOf(type) : -1;
    return index === -1 ? EXTRA_TYPE_ORDER.length : index;
}

export function useSpecialFeatures(itemId: string | null | undefined, enabled: boolean = true) {
    return useQuery<BaseItemDto[]>({
        queryKey: ['specialFeatures', itemId],
        queryFn: async (): Promise<BaseItemDto[]> => {
            const api = getApi();
            const libraryApi = getLibraryApi(api);
            const response = await libraryApi.getSpecialFeatures({
                itemId: itemId!,
                userId: getUserId() ?? undefined,
            });
            return [...(response.data ?? [])].sort(
                (a, b) =>
                    extraTypeRank(a.ExtraType) - extraTypeRank(b.ExtraType) ||
                    (a.SortName ?? a.Name ?? '').localeCompare(b.SortName ?? b.Name ?? '')
            );
        },
        enabled: !!itemId && enabled,
        ...getRetryConfig(),
        staleTime: 5 * 60 * 1000,
    });
}

import { getApi } from '../../api/getApi';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { getLibraryStructureApi } from '@jellyfin/sdk/lib/utils/api/library-structure-api';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getEnvironmentApi } from '@jellyfin/sdk/lib/utils/api/environment-api';
import { getLocalizationApi } from '@jellyfin/sdk/lib/utils/api/localization-api';
import type {
    CollectionType,
    CollectionTypeOptions,
    LibraryOptions,
    VirtualFolderInfo,
} from '@jellyfin/sdk/lib/generated-client/models';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

const librariesKey = () => ['admin', 'libraries', getServerUrl()];

const invalidateLibraries = (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'libraries'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'mediaFolders'] });
    queryClient.invalidateQueries({ queryKey: ['userViews'] });
};

export const isLibraryScanning = (library: VirtualFolderInfo) => library.RefreshStatus === 'Active';

export function useLibraries() {
    return useQuery({
        queryKey: librariesKey(),
        queryFn: async () => {
            const response = await getLibraryStructureApi(getApi()).getVirtualFolders();
            return response.data;
        },
        ...getRetryConfig(),
        refetchInterval: (query) => (query.state.data?.some(isLibraryScanning) ? 2000 : 15 * 1000),
    });
}

export interface AddLibraryInput {
    name: string;
    collectionType?: CollectionTypeOptions;
    paths: string[];
    refreshLibrary: boolean;
}

export function useAddLibrary() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ name, collectionType, paths, refreshLibrary }: AddLibraryInput) => {
            await getLibraryStructureApi(getApi()).addVirtualFolder({
                name,
                collectionType,
                refreshLibrary,
                addVirtualFolderDto: {
                    LibraryOptions: {
                        Enabled: true,
                        PathInfos: paths.map((path) => ({ Path: path })),
                    },
                },
            });
        },
        onSuccess: () => invalidateLibraries(queryClient),
    });
}

export function useRemoveLibrary() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (name: string) => {
            await getLibraryStructureApi(getApi()).removeVirtualFolder({
                name,
                refreshLibrary: true,
            });
        },
        onSuccess: () => invalidateLibraries(queryClient),
    });
}

export function useRenameLibrary() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ name, newName }: { name: string; newName: string }) => {
            await getLibraryStructureApi(getApi()).renameVirtualFolder({
                name,
                newName,
                refreshLibrary: true,
            });
        },
        onSuccess: () => invalidateLibraries(queryClient),
    });
}

export function useAddLibraryPath() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ name, path }: { name: string; path: string }) => {
            await getLibraryStructureApi(getApi()).addMediaPath({
                mediaPathDto: { Name: name, PathInfo: { Path: path } },
                refreshLibrary: true,
            });
        },
        onSuccess: () => invalidateLibraries(queryClient),
    });
}

export function useRemoveLibraryPath() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ name, path }: { name: string; path: string }) => {
            await getLibraryStructureApi(getApi()).removeMediaPath({
                name,
                path,
                refreshLibrary: true,
            });
        },
        onSuccess: () => invalidateLibraries(queryClient),
    });
}

export function useScanLibrary() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (itemId: string) => {
            await getLibraryApi(getApi()).refreshItem({
                itemId,
                metadataRefreshMode: 'Default',
                imageRefreshMode: 'Default',
                replaceAllMetadata: false,
                replaceAllImages: false,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin', 'libraries'] });
        },
    });
}

export function useServerDirectories(path: string | undefined, enabled = true) {
    return useQuery({
        queryKey: ['admin', 'directories', getServerUrl(), path ?? null],
        queryFn: async () => {
            const api = getEnvironmentApi(getApi());
            const response = path
                ? await api.getDirectoryContents({ path, includeDirectories: true })
                : await api.getDrives();
            return response.data;
        },
        enabled,
        ...getRetryConfig(),
        staleTime: 30 * 1000,
    });
}

export function useServerParentPath(path: string | undefined) {
    return useQuery({
        queryKey: ['admin', 'parentPath', getServerUrl(), path],
        queryFn: async () => {
            const response = await getEnvironmentApi(getApi()).getParentPath({
                path: path!,
            });
            return response.data || null;
        },
        enabled: !!path,
        ...getRetryConfig(),
        staleTime: 5 * 60 * 1000,
    });
}

export function useLibraryOptionsInfo(collectionType: CollectionTypeOptions | null | undefined) {
    return useQuery({
        queryKey: ['admin', 'libraryOptionsInfo', getServerUrl(), collectionType ?? null],
        queryFn: async () => {
            const response = await getLibraryApi(getApi()).getLibraryOptionsInfo({
                libraryContentType: (collectionType ?? undefined) as CollectionType | undefined,
                isNewLibrary: false,
            });
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: 5 * 60 * 1000,
    });
}

export function useCultures() {
    return useQuery({
        queryKey: ['admin', 'cultures', getServerUrl()],
        queryFn: async () => {
            const response = await getLocalizationApi(getApi()).getCultures();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: Infinity,
    });
}

export function useCountries() {
    return useQuery({
        queryKey: ['admin', 'countries', getServerUrl()],
        queryFn: async () => {
            const response = await getLocalizationApi(getApi()).getCountries();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: Infinity,
    });
}

export type LibraryOptionsPatch =
    | Partial<LibraryOptions>
    | ((current: LibraryOptions) => Partial<LibraryOptions>);

const findOptions = (queryClient: QueryClient, id: string) =>
    queryClient
        .getQueryData<VirtualFolderInfo[]>(librariesKey())
        ?.find((library) => library.ItemId === id)?.LibraryOptions;

export function useUpdateLibraryOptions() {
    const queryClient = useQueryClient();
    return useMutation({
        onMutate: async ({ id, patch }: { id: string; patch: LibraryOptionsPatch }) => {
            await queryClient.cancelQueries({ queryKey: librariesKey() });
            const previous = queryClient.getQueryData<VirtualFolderInfo[]>(librariesKey());
            const current = findOptions(queryClient, id) ?? {};
            const next = { ...current, ...(typeof patch === 'function' ? patch(current) : patch) };
            if (previous) {
                queryClient.setQueryData<VirtualFolderInfo[]>(
                    librariesKey(),
                    previous.map((library) =>
                        library.ItemId === id ? { ...library, LibraryOptions: next } : library
                    )
                );
            }
            return { previous, next };
        },
        mutationFn: async ({ id }: { id: string; patch: LibraryOptionsPatch }) => {
            const options = findOptions(queryClient, id);
            if (!options) throw new Error('Library not loaded');
            await getLibraryStructureApi(getApi()).updateLibraryOptions({
                updateLibraryOptionsDto: { Id: id, LibraryOptions: options },
            });
        },
        onError: (_error, _variables, context) => {
            if (context?.previous) queryClient.setQueryData(librariesKey(), context.previous);
        },
        onSettled: () => invalidateLibraries(queryClient),
    });
}

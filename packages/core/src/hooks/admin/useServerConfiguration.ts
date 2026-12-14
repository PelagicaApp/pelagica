import { getApi } from '../../api/getApi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import { getLocalizationApi } from '@jellyfin/sdk/lib/utils/api/localization-api';
import type {
    BrandingOptionsDto,
    EncodingOptions,
    LiveTvOptions,
    MetadataConfiguration,
    ServerConfiguration,
    XbmcMetadataOptions,
} from '@jellyfin/sdk/lib/generated-client/models';
import { getServerUrl } from '../../utils/localstorageCredentials';
import { getRetryConfig } from '../../utils/authErrorHandler';

export interface NamedConfigurations {
    branding: BrandingOptionsDto;
    encoding: EncodingOptions;
    livetv: LiveTvOptions;
    metadata: MetadataConfiguration;
    xbmcmetadata: XbmcMetadataOptions;
}

export type NamedConfigurationKey = keyof NamedConfigurations;

export type ConfigPatch<T> = Partial<T> | ((current: T) => Partial<T>);

const serverConfigKey = () => ['admin', 'serverConfiguration', getServerUrl()];
export const namedConfigKey = (key: string) => ['admin', 'namedConfiguration', getServerUrl(), key];

export function useServerConfiguration() {
    return useQuery({
        queryKey: serverConfigKey(),
        queryFn: async () => {
            const response = await getSystemApi(getApi()).getConfiguration();
            return response.data;
        },
        ...getRetryConfig(),
    });
}

export function useNamedConfiguration<K extends NamedConfigurationKey>(key: K) {
    return useQuery({
        queryKey: namedConfigKey(key),
        queryFn: async () => {
            // The SDK types this endpoint as a file, but the server returns JSON.
            const response = await getSystemApi(getApi()).getNamedConfiguration({
                key,
            });
            return response.data as unknown as NamedConfigurations[K];
        },
        ...getRetryConfig(),
    });
}

function useOptimisticConfigUpdate<T extends object>(
    queryKey: () => unknown[],
    save: (config: T) => Promise<unknown>,
    alsoInvalidate: unknown[][] = []
) {
    const queryClient = useQueryClient();
    return useMutation({
        onMutate: async (patch: ConfigPatch<T>) => {
            await queryClient.cancelQueries({ queryKey: queryKey() });
            const previous = queryClient.getQueryData<T>(queryKey());
            if (previous) {
                const changes = typeof patch === 'function' ? patch(previous) : patch;
                queryClient.setQueryData<T>(queryKey(), { ...previous, ...changes });
            }
            return { previous };
        },
        mutationFn: async () => {
            const config = queryClient.getQueryData<T>(queryKey());
            if (!config) throw new Error('Configuration not loaded');
            await save(config);
        },
        onError: (_error, _patch, context) => {
            if (context?.previous) queryClient.setQueryData(queryKey(), context.previous);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: queryKey() });
            alsoInvalidate.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
        },
    });
}

export function useUpdateServerConfiguration() {
    return useOptimisticConfigUpdate<ServerConfiguration>(serverConfigKey, (serverConfiguration) =>
        getSystemApi(getApi()).updateConfiguration({ serverConfiguration })
    );
}

export function useUpdateNamedConfiguration<K extends NamedConfigurationKey>(key: K) {
    return useOptimisticConfigUpdate<NamedConfigurations[K]>(
        () => namedConfigKey(key),
        (body) =>
            key === 'branding'
                ? getSystemApi(getApi()).updateBrandingConfiguration({
                      brandingOptionsDto: body as BrandingOptionsDto,
                  })
                : getSystemApi(getApi()).updateNamedConfiguration({ key, body }),
        key === 'branding' ? [['serverBranding']] : []
    );
}

export function useServerLocalizationOptions() {
    return useQuery({
        queryKey: ['admin', 'localizationOptions', getServerUrl()],
        queryFn: async () => {
            const response = await getLocalizationApi(getApi()).getLocalizationOptions();
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: Infinity,
    });
}

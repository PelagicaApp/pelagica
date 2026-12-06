import type {
    ImageOption,
    ImageType,
    LibraryOptionInfoDto,
    LibraryOptions,
    LibraryTypeOptionsDto,
    TypeOptions,
} from '@jellyfin/sdk/lib/generated-client/models';

export interface ProviderState {
    name: string;
    enabled: boolean;
}

/**
 * Orders the providers the server offers by the library's saved order (unknown ones last,
 * in server order) and resolves whether each one is enabled.
 */
export function resolveProviders(
    available: LibraryOptionInfoDto[] | undefined,
    order: string[] | null | undefined,
    isEnabled: (provider: LibraryOptionInfoDto) => boolean
): ProviderState[] {
    const rank = (name: string) => {
        const index = order?.indexOf(name) ?? -1;
        return index === -1 ? Infinity : index;
    };
    return (available ?? [])
        .filter((p): p is LibraryOptionInfoDto & { Name: string } => !!p.Name)
        .map((provider, index) => ({ provider, index }))
        .sort((a, b) => rank(a.provider.Name) - rank(b.provider.Name) || a.index - b.index)
        .map(({ provider }) => ({ name: provider.Name, enabled: isEnabled(provider) }));
}

/** Providers stored as an order list plus a list of disabled names (readers, subtitles, …). */
export function resolveDisabledList(
    available: LibraryOptionInfoDto[] | undefined,
    order: string[] | null | undefined,
    disabled: string[] | null | undefined
) {
    return resolveProviders(available, order, (p) => !disabled?.includes(p.Name!));
}

export const toDisabledList = (providers: ProviderState[]) => ({
    order: providers.map((p) => p.name),
    disabled: providers.filter((p) => !p.enabled).map((p) => p.name),
});

const enabledNames = (providers: ProviderState[]) =>
    providers.filter((p) => p.enabled).map((p) => p.name);

export const findTypeOptions = (options: LibraryOptions, type: string) =>
    options.TypeOptions?.find((entry) => entry.Type === type);

const enabledIn = (list: string[] | null | undefined) => (provider: LibraryOptionInfoDto) =>
    list ? list.includes(provider.Name!) : !!provider.DefaultEnabled;

export interface ResolvedTypeOptions {
    type: string;
    metadataFetchers: ProviderState[];
    imageFetchers: ProviderState[];
    similarItemProviders: ProviderState[];
    imageOptions: ImageOption[];
}

export function resolveTypeOptions(
    options: LibraryOptions,
    info: LibraryTypeOptionsDto
): ResolvedTypeOptions {
    const type = info.Type ?? '';
    const saved = findTypeOptions(options, type);
    return {
        type,
        metadataFetchers: resolveProviders(
            info.MetadataFetchers,
            saved?.MetadataFetcherOrder,
            enabledIn(saved?.MetadataFetchers)
        ),
        imageFetchers: resolveProviders(
            info.ImageFetchers,
            saved?.ImageFetcherOrder,
            enabledIn(saved?.ImageFetchers)
        ),
        similarItemProviders: resolveProviders(
            info.SimilarItemProviders,
            saved?.SimilarItemProviderOrder,
            enabledIn(saved?.SimilarItemProviders)
        ),
        imageOptions: saved?.ImageOptions ?? info.DefaultImageOptions ?? [],
    };
}

const toTypeOptions = (resolved: ResolvedTypeOptions): TypeOptions => ({
    Type: resolved.type,
    MetadataFetchers: enabledNames(resolved.metadataFetchers),
    MetadataFetcherOrder: resolved.metadataFetchers.map((p) => p.name),
    ImageFetchers: enabledNames(resolved.imageFetchers),
    ImageFetcherOrder: resolved.imageFetchers.map((p) => p.name),
    SimilarItemProviders: enabledNames(resolved.similarItemProviders),
    SimilarItemProviderOrder: resolved.similarItemProviders.map((p) => p.name),
    ImageOptions: resolved.imageOptions,
});

/**
 * Writes one type's options back. Every type the server offers gets a complete entry, so the
 * server never falls back to half-filled lists (like Jellyfin's own dashboard does on save).
 */
export function withTypeOptions(
    options: LibraryOptions,
    available: LibraryTypeOptionsDto[],
    type: string,
    patch: Partial<Omit<ResolvedTypeOptions, 'type'>>
): LibraryOptions {
    const entries = available
        .filter((info) => info.Type)
        .map((info) => {
            const resolved = resolveTypeOptions(options, info);
            return toTypeOptions(info.Type === type ? { ...resolved, ...patch } : resolved);
        });
    // Keep saved entries for types the server didn't list
    const extra = (options.TypeOptions ?? []).filter(
        (entry) => !entries.some((e) => e.Type === entry.Type)
    );
    return { ...options, TypeOptions: [...entries, ...extra] };
}

/** Image types where several images can be downloaded, the rest are on/off. */
export const MULTI_IMAGE_TYPES: ImageType[] = ['Backdrop', 'Screenshot'];

export function getImageOption(
    imageOptions: ImageOption[],
    defaults: ImageOption[] | undefined,
    type: ImageType
): ImageOption {
    return (
        imageOptions.find((o) => o.Type === type) ??
        defaults?.find((o) => o.Type === type) ?? {
            Type: type,
            Limit: type === 'Primary' ? 1 : 0,
            MinWidth: 0,
        }
    );
}

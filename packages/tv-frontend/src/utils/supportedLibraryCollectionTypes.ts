import { getLibraryType, type LibraryType } from '@pelagica/core';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';

export const SUPPORTED_LIBRARY_COLLECTION_TYPES: LibraryType[] = [
    'movies',
    'tvshows',
    'boxsets',
    'mixed',
];

export function isSupportedLibrary(view: BaseItemDto): boolean {
    const type = getLibraryType(view);
    return !!type && SUPPORTED_LIBRARY_COLLECTION_TYPES.includes(type);
}

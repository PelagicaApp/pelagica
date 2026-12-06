import type {
    CollectionTypeOptions,
    LibraryOptions,
    LibraryOptionsResultDto,
    VirtualFolderInfo,
} from '@jellyfin/sdk/lib/generated-client/models';
import type { LibraryOptionsPatch } from '@pelagica/core';

export interface LibrarySettingsProps {
    library: VirtualFolderInfo;
    options: LibraryOptions;
    info: LibraryOptionsResultDto | undefined;
    update: (patch: LibraryOptionsPatch) => void;
}

/** Radix Select can't hold an empty value, so "not set" uses this sentinel. */
export const NONE = '__none__';

const VIDEO_TYPES: (CollectionTypeOptions | undefined)[] = [
    'movies',
    'tvshows',
    'musicvideos',
    'homevideos',
    'mixed',
    undefined,
];

/** Which settings apply to a library, by its content type (mirrors Jellyfin's dashboard). */
export const getLibraryFeatures = (type: CollectionTypeOptions | null | undefined) => {
    const t = type ?? undefined;
    const video = VIDEO_TYPES.includes(t);
    return {
        video,
        music: t === 'music',
        shows: t === 'tvshows',
        movies: t === 'movies' || t === 'mixed',
        photos: t === 'homevideos',
        // Home videos aren't matched against online databases
        metadataLanguage: t !== 'homevideos',
        subtitles: video && t !== 'homevideos',
    };
};


import {
    BookOpen,
    Clapperboard,
    Film,
    Folder,
    Library,
    Music,
    Tv,
    Video,
    type LucideIcon,
} from 'lucide-react';
import type { CollectionTypeOptions } from '@jellyfin/sdk/lib/generated-client/models';

export interface CollectionTypeInfo {
    value: CollectionTypeOptions;
    labelKey: string;
    icon: LucideIcon;
}

// The ones that can be picked when creating a library.
export const COLLECTION_TYPES: CollectionTypeInfo[] = [
    { value: 'movies', labelKey: 'library_type_movies', icon: Film },
    { value: 'tvshows', labelKey: 'library_type_tvshows', icon: Tv },
    { value: 'music', labelKey: 'library_type_music', icon: Music },
    { value: 'musicvideos', labelKey: 'library_type_musicvideos', icon: Clapperboard },
    { value: 'homevideos', labelKey: 'library_type_homevideos', icon: Video },
    { value: 'books', labelKey: 'library_type_books', icon: BookOpen },
    { value: 'mixed', labelKey: 'library_type_mixed', icon: Folder },
];

const BOXSETS: CollectionTypeInfo = {
    value: 'boxsets',
    labelKey: 'library_type_boxsets',
    icon: Library,
};

export const getCollectionTypeInfo = (type?: CollectionTypeOptions | null): CollectionTypeInfo =>
    type === 'boxsets'
        ? BOXSETS
        : (COLLECTION_TYPES.find((c) => c.value === type) ??
          COLLECTION_TYPES[COLLECTION_TYPES.length - 1]);

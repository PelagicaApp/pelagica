import type {
    BaseItemDto,
    BaseItemKind,
    CollectionType,
} from '@jellyfin/sdk/lib/generated-client/models';
import { COLLECTION_ITEM_TYPES } from './collectionItemTypes';

export type LibraryType = CollectionType | 'mixed';

const MIXED_LIBRARY_ITEM_TYPES: BaseItemKind[] = ['Movie', 'Series', 'Video'];

export function getLibraryType(view: BaseItemDto | undefined): LibraryType | undefined {
    if (!view) return undefined;
    if (view.CollectionType) return view.CollectionType;
    if (view.Type === 'CollectionFolder') return 'mixed';
    return undefined;
}

export function getLibraryItemTypes(type: LibraryType | undefined): BaseItemKind[] | undefined {
    if (!type) return undefined;
    if (type === 'mixed') return MIXED_LIBRARY_ITEM_TYPES;
    return COLLECTION_ITEM_TYPES[type];
}

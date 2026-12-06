import { useTranslation } from 'react-i18next';
import { resolveTypeOptions, withTypeOptions, type ResolvedTypeOptions } from './providers';
import type { LibrarySettingsProps } from './features';

export const useItemTypeLabel = () => {
    const { t } = useTranslation('admin');
    return (type: string) => t(`library_item_type_${type}`, { defaultValue: type });
};

/** Per-item-type providers (metadata, images, similar items) and a way to change them. */
export const useTypeOptions = ({ options, info, update }: LibrarySettingsProps) => {
    const available = info?.TypeOptions ?? [];
    const resolved = available
        .filter((entry) => entry.Type)
        .map((entry) => ({ info: entry, ...resolveTypeOptions(options, entry) }));
    // Applied to the latest saved options, so quick edits to different types don't clash
    const patch = (type: string, changes: Partial<Omit<ResolvedTypeOptions, 'type'>>) =>
        update((current) => ({
            TypeOptions: withTypeOptions(current, available, type, changes).TypeOptions,
        }));
    return { resolved, patch };
};

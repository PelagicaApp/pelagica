import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { PolicySwitch } from '../../user/PolicySwitch';
import { ProviderList } from './ProviderList';
import { resolveDisabledList, resolveProviders, toDisabledList } from './providers';
import { useItemTypeLabel, useTypeOptions } from './useTypeOptions';
import { SettingsSection, SwitchGroup } from './shared';
import type { LibrarySettingsProps } from './features';

export const MetadataNotice = () => {
    const { t } = useTranslation('admin');
    return (
        <div className="flex gap-3 rounded-2xl border border-border bg-accent/40 p-3 text-sm">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
            <p className="text-muted-foreground">{t('library_metadata_notice')}</p>
        </div>
    );
};

export const LibraryMetadataTab = (props: LibrarySettingsProps) => {
    const { t } = useTranslation('admin');
    const { options, info, update } = props;
    const typeLabel = useItemTypeLabel();
    const { resolved, patch } = useTypeOptions(props);

    const savers = resolveProviders(info?.MetadataSavers, null, (p) =>
        options.MetadataSavers ? options.MetadataSavers.includes(p.Name!) : !!p.DefaultEnabled
    );
    const readers = resolveDisabledList(
        info?.MetadataReaders,
        options.LocalMetadataReaderOrder,
        options.DisabledLocalMetadataReaders
    );
    const withFetchers = resolved.filter((r) => r.metadataFetchers.length > 0);
    const withSimilar = resolved.filter((r) => r.similarItemProviders.length > 0);

    return (
        <div className="flex flex-col gap-4">
            <MetadataNotice />

            {withFetchers.length > 0 && (
                <SettingsSection
                    title={t('library_section_metadata_fetchers')}
                    description={t('library_metadata_fetchers_description')}
                >
                    {withFetchers.map((entry) => (
                        <ProviderList
                            key={entry.type}
                            title={typeLabel(entry.type)}
                            providers={entry.metadataFetchers}
                            onChange={(metadataFetchers) => patch(entry.type, { metadataFetchers })}
                        />
                    ))}
                </SettingsSection>
            )}

            <SettingsSection title={t('library_section_local_metadata')}>
                <ProviderList
                    title={t('library_metadata_savers')}
                    description={t('library_metadata_savers_description')}
                    providers={savers}
                    orderable={false}
                    onChange={(next) =>
                        update({
                            MetadataSavers: next.filter((p) => p.enabled).map((p) => p.name),
                        })
                    }
                />
                {readers.length > 1 && (
                    <ProviderList
                        title={t('library_metadata_readers')}
                        description={t('library_metadata_readers_description')}
                        providers={readers}
                        onChange={(next) => {
                            const { order, disabled } = toDisabledList(next);
                            update({
                                LocalMetadataReaderOrder: order,
                                DisabledLocalMetadataReaders: disabled,
                            });
                        }}
                    />
                )}
                <SwitchGroup>
                    <PolicySwitch
                        label={t('library_opt_save_local_metadata')}
                        description={t('library_opt_save_local_metadata_description')}
                        checked={!!options.SaveLocalMetadata}
                        onCheckedChange={(SaveLocalMetadata) => update({ SaveLocalMetadata })}
                    />
                </SwitchGroup>
            </SettingsSection>

            {withSimilar.length > 0 && (
                <SettingsSection
                    title={t('library_section_similar_items')}
                    description={t('library_similar_items_description')}
                >
                    {withSimilar.map((entry) => (
                        <ProviderList
                            key={entry.type}
                            title={typeLabel(entry.type)}
                            providers={entry.similarItemProviders}
                            onChange={(similarItemProviders) =>
                                patch(entry.type, { similarItemProviders })
                            }
                        />
                    ))}
                </SettingsSection>
            )}
        </div>
    );
};

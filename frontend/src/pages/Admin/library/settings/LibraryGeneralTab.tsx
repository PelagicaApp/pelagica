import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { EmbeddedSubtitleOptions } from '@jellyfin/sdk/lib/generated-client/models';
import { useAddLibraryPath, useCountries, useCultures, useRemoveLibraryPath } from '@pelagica/core';
import { PolicySwitch } from '../../user/PolicySwitch';
import { AddFolderInput } from '../AddFolderInput';
import { FolderList } from '../FolderList';
import { SelectField, SettingsSection, SwitchGroup, TextField } from './shared';
import { getLibraryFeatures, NONE, type LibrarySettingsProps } from './features';

const REFRESH_INTERVALS = [0, 30, 60, 90, 180, 365];
const EMBEDDED_SUBTITLES: EmbeddedSubtitleOptions[] = [
    'AllowAll',
    'AllowText',
    'AllowImage',
    'AllowNone',
];

const FoldersSection = ({ library }: Pick<LibrarySettingsProps, 'library'>) => {
    const { t } = useTranslation('admin');
    const addPath = useAddLibraryPath();
    const removePath = useRemoveLibraryPath();
    const name = library.Name!;
    const paths = library.Locations ?? [];

    return (
        <SettingsSection
            title={t('library_folders')}
            description={t('library_folders_description', { name })}
        >
            <FolderList
                paths={paths}
                disabled={removePath.isPending}
                pendingPath={removePath.isPending ? removePath.variables?.path : undefined}
                onRemove={(path) =>
                    removePath.mutate(
                        { name, path },
                        {
                            onSuccess: () => toast.success(t('library_folder_removed')),
                            onError: () => toast.error(t('library_folder_remove_failed')),
                        }
                    )
                }
            />
            <AddFolderInput
                isPending={addPath.isPending}
                onAdd={(path) => {
                    if (paths.includes(path)) return;
                    addPath.mutate(
                        { name, path },
                        {
                            onSuccess: () => toast.success(t('library_folder_added')),
                            onError: () => toast.error(t('library_folder_add_failed')),
                        }
                    );
                }}
            />
        </SettingsSection>
    );
};

export const LibraryGeneralTab = ({ library, options, update }: LibrarySettingsProps) => {
    const { t, i18n } = useTranslation('admin');
    const features = getLibraryFeatures(library.CollectionType);
    const { data: cultures } = useCultures();
    const { data: countries } = useCountries();

    const languageOptions = useMemo(
        () => [
            { value: NONE, label: t('library_any') },
            ...(cultures ?? [])
                .filter((c) => c.TwoLetterISOLanguageName)
                .sort((a, b) =>
                    (a.DisplayName ?? '').localeCompare(b.DisplayName ?? '', i18n.language)
                )
                .map((c) => ({
                    value: c.TwoLetterISOLanguageName!,
                    label: c.DisplayName ?? c.Name ?? c.TwoLetterISOLanguageName!,
                })),
        ],
        [cultures, t, i18n.language]
    );

    const countryOptions = useMemo(
        () => [
            { value: NONE, label: t('library_any') },
            ...(countries ?? [])
                .filter((c) => c.TwoLetterISORegionName)
                .sort((a, b) =>
                    (a.DisplayName ?? '').localeCompare(b.DisplayName ?? '', i18n.language)
                )
                .map((c) => ({
                    value: c.TwoLetterISORegionName!,
                    label: c.DisplayName ?? c.Name ?? c.TwoLetterISORegionName!,
                })),
        ],
        [countries, t, i18n.language]
    );

    return (
        <div className="flex flex-col gap-4">
            <SettingsSection title={t('library_section_general')}>
                <SwitchGroup>
                    <PolicySwitch
                        label={t('library_opt_enabled')}
                        description={t('library_opt_enabled_description')}
                        checked={options.Enabled !== false}
                        onCheckedChange={(Enabled) => update({ Enabled })}
                    />
                    <PolicySwitch
                        label={t('library_opt_realtime_monitor')}
                        description={t('library_opt_realtime_monitor_description')}
                        checked={!!options.EnableRealtimeMonitor}
                        onCheckedChange={(EnableRealtimeMonitor) =>
                            update({ EnableRealtimeMonitor })
                        }
                    />
                    {features.photos && (
                        <PolicySwitch
                            label={t('library_opt_enable_photos')}
                            description={t('library_opt_enable_photos_description')}
                            checked={!!options.EnablePhotos}
                            onCheckedChange={(EnablePhotos) => update({ EnablePhotos })}
                        />
                    )}
                </SwitchGroup>
            </SettingsSection>

            <FoldersSection library={library} />

            {features.metadataLanguage && (
                <SettingsSection title={t('library_section_language')}>
                    <SelectField
                        label={t('library_opt_language')}
                        value={options.PreferredMetadataLanguage || NONE}
                        options={languageOptions}
                        onValueChange={(v) =>
                            update({ PreferredMetadataLanguage: v === NONE ? null : v })
                        }
                    />
                    <SelectField
                        label={t('library_opt_country')}
                        value={options.MetadataCountryCode || NONE}
                        options={countryOptions}
                        onValueChange={(v) =>
                            update({ MetadataCountryCode: v === NONE ? null : v })
                        }
                    />
                </SettingsSection>
            )}

            <SettingsSection title={t('library_section_content')}>
                {features.shows && (
                    <TextField
                        label={t('library_opt_season_zero_name')}
                        value={options.SeasonZeroDisplayName ?? ''}
                        onCommit={(SeasonZeroDisplayName) => update({ SeasonZeroDisplayName })}
                    />
                )}
                {features.video && (
                    <SelectField
                        label={t('library_opt_embedded_subtitles')}
                        description={t('library_opt_embedded_subtitles_description')}
                        value={options.AllowEmbeddedSubtitles ?? 'AllowAll'}
                        options={EMBEDDED_SUBTITLES.map((value) => ({
                            value,
                            label: t(`library_embedded_subtitles_${value}`),
                        }))}
                        onValueChange={(v) =>
                            update({ AllowEmbeddedSubtitles: v as EmbeddedSubtitleOptions })
                        }
                    />
                )}
                <SelectField
                    label={t('library_opt_refresh_interval')}
                    description={t('library_opt_refresh_interval_description')}
                    value={String(options.AutomaticRefreshIntervalDays ?? 0)}
                    options={REFRESH_INTERVALS.map((days) => ({
                        value: String(days),
                        label:
                            days === 0
                                ? t('library_refresh_never')
                                : t('library_refresh_days', { count: days }),
                    }))}
                    onValueChange={(v) => update({ AutomaticRefreshIntervalDays: Number(v) })}
                />
                <SwitchGroup>
                    {features.video && (
                        <PolicySwitch
                            label={t('library_opt_embedded_titles')}
                            description={t('library_opt_embedded_titles_description')}
                            checked={!!options.EnableEmbeddedTitles}
                            onCheckedChange={(EnableEmbeddedTitles) =>
                                update({ EnableEmbeddedTitles })
                            }
                        />
                    )}
                    {features.movies && (
                        <PolicySwitch
                            label={t('library_opt_embedded_extras_titles')}
                            description={t('library_opt_embedded_extras_titles_description')}
                            checked={!!options.EnableEmbeddedExtrasTitles}
                            onCheckedChange={(EnableEmbeddedExtrasTitles) =>
                                update({ EnableEmbeddedExtrasTitles })
                            }
                        />
                    )}
                    {features.shows && (
                        <PolicySwitch
                            label={t('library_opt_embedded_episode_infos')}
                            description={t('library_opt_embedded_episode_infos_description')}
                            checked={!!options.EnableEmbeddedEpisodeInfos}
                            onCheckedChange={(EnableEmbeddedEpisodeInfos) =>
                                update({ EnableEmbeddedEpisodeInfos })
                            }
                        />
                    )}
                    {features.shows && (
                        <PolicySwitch
                            label={t('library_opt_series_grouping')}
                            description={t('library_opt_series_grouping_description')}
                            checked={!!options.EnableAutomaticSeriesGrouping}
                            onCheckedChange={(EnableAutomaticSeriesGrouping) =>
                                update({ EnableAutomaticSeriesGrouping })
                            }
                        />
                    )}
                    {features.movies && (
                        <PolicySwitch
                            label={t('library_opt_add_to_collection')}
                            description={t('library_opt_add_to_collection_description')}
                            checked={!!options.AutomaticallyAddToCollection}
                            onCheckedChange={(AutomaticallyAddToCollection) =>
                                update({ AutomaticallyAddToCollection })
                            }
                        />
                    )}
                </SwitchGroup>
            </SettingsSection>
        </div>
    );
};

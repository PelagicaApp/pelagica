import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useServerConfiguration, useUpdateServerConfiguration } from '@pelagica/core';
import {
    ImageResolution,
    type ServerConfiguration,
} from '@jellyfin/sdk/lib/generated-client/models';
import { LibrariesHeader } from './library/LibrariesHeader';
import { ServerSettingsState } from './library/server/ServerSettingsState';
import { NumberField, SelectField, SettingsSection } from './library/settings/shared';
import { useLocaleOptions } from './library/settings/useLocaleOptions';

const AdminLibraryMetadataPage = () => {
    const { t } = useTranslation('admin');
    const { data: config, isLoading, isError } = useServerConfiguration();
    const updateConfig = useUpdateServerConfiguration();
    const { languageOptions, countryOptions } = useLocaleOptions({ withAny: false });

    const update = (patch: Partial<ServerConfiguration>) =>
        updateConfig.mutate(patch, {
            onError: () => toast.error(t('server_settings_save_failed')),
        });

    const resolutionOptions = Object.values(ImageResolution).map((value) => ({
        value,
        label:
            value === ImageResolution.MatchSource
                ? t('libraries_resolution_match_source')
                : `${value.slice(1)}p`,
    }));

    return (
        <div className="flex flex-col gap-6">
            <LibrariesHeader />
            <ServerSettingsState isLoading={isLoading} isError={isError}>
                {config && (
                    <>
                        <SettingsSection
                            title={t('libraries_section_metadata_language')}
                            description={t('libraries_metadata_language_description')}
                        >
                            <SelectField
                                label={t('library_opt_language')}
                                value={config.PreferredMetadataLanguage ?? ''}
                                options={languageOptions}
                                onValueChange={(PreferredMetadataLanguage) =>
                                    update({ PreferredMetadataLanguage })
                                }
                            />
                            <SelectField
                                label={t('library_opt_country')}
                                value={config.MetadataCountryCode ?? ''}
                                options={countryOptions}
                                onValueChange={(MetadataCountryCode) =>
                                    update({ MetadataCountryCode })
                                }
                            />
                        </SettingsSection>

                        <SettingsSection
                            title={t('libraries_section_chapters')}
                            description={t('libraries_chapters_description')}
                        >
                            <NumberField
                                label={t('libraries_opt_dummy_chapter_duration')}
                                description={t('libraries_opt_dummy_chapter_duration_description')}
                                value={config.DummyChapterDuration ?? 0}
                                onCommit={(DummyChapterDuration) =>
                                    update({ DummyChapterDuration })
                                }
                            />
                            <SelectField
                                label={t('libraries_opt_chapter_image_resolution')}
                                description={t(
                                    'libraries_opt_chapter_image_resolution_description'
                                )}
                                value={config.ChapterImageResolution ?? ImageResolution.MatchSource}
                                options={resolutionOptions}
                                onValueChange={(v) =>
                                    update({ ChapterImageResolution: v as ImageResolution })
                                }
                            />
                        </SettingsSection>
                    </>
                )}
            </ServerSettingsState>
        </div>
    );
};

export default AdminLibraryMetadataPage;

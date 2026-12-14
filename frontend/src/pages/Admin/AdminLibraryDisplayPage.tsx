import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
    useNamedConfiguration,
    useServerConfiguration,
    useUpdateNamedConfiguration,
    useUpdateServerConfiguration,
} from '@pelagica/core';
import type { ServerConfiguration } from '@jellyfin/sdk/lib/generated-client/models';
import { PolicySwitch } from './user/PolicySwitch';
import { LibrariesHeader } from './library/LibrariesHeader';
import { ServerSettingsState } from './library/server/ServerSettingsState';
import { SelectField, SettingsSection, SwitchGroup } from './library/settings/shared';

const AdminLibraryDisplayPage = () => {
    const { t } = useTranslation('admin');
    const { data: config, isLoading, isError } = useServerConfiguration();
    const {
        data: metadata,
        isLoading: metadataLoading,
        isError: metadataError,
    } = useNamedConfiguration('metadata');
    const updateConfig = useUpdateServerConfiguration();
    const updateMetadata = useUpdateNamedConfiguration('metadata');

    const onError = () => toast.error(t('server_settings_save_failed'));
    const update = (patch: Partial<ServerConfiguration>) => updateConfig.mutate(patch, { onError });

    return (
        <div className="flex flex-col gap-6">
            <LibrariesHeader />
            <ServerSettingsState
                isLoading={isLoading || metadataLoading}
                isError={isError || metadataError}
            >
                {config && metadata && (
                    <>
                        <SettingsSection title={t('libraries_section_date_added')}>
                            <SelectField
                                label={t('libraries_opt_date_added')}
                                description={t('libraries_opt_date_added_description')}
                                value={metadata.UseFileCreationTimeForDateAdded ? 'file' : 'scan'}
                                options={[
                                    { value: 'scan', label: t('libraries_date_added_scan') },
                                    { value: 'file', label: t('libraries_date_added_file') },
                                ]}
                                onValueChange={(v) =>
                                    updateMetadata.mutate(
                                        { UseFileCreationTimeForDateAdded: v === 'file' },
                                        { onError }
                                    )
                                }
                            />
                        </SettingsSection>

                        <SettingsSection title={t('libraries_section_display')}>
                            <SwitchGroup>
                                <PolicySwitch
                                    label={t('libraries_opt_folder_view')}
                                    description={t('libraries_opt_folder_view_description')}
                                    checked={!!config.EnableFolderView}
                                    onCheckedChange={(EnableFolderView) =>
                                        update({ EnableFolderView })
                                    }
                                />
                                <PolicySwitch
                                    label={t('libraries_opt_specials_within_seasons')}
                                    description={t(
                                        'libraries_opt_specials_within_seasons_description'
                                    )}
                                    checked={!!config.DisplaySpecialsWithinSeasons}
                                    onCheckedChange={(DisplaySpecialsWithinSeasons) =>
                                        update({ DisplaySpecialsWithinSeasons })
                                    }
                                />
                                <PolicySwitch
                                    label={t('libraries_opt_group_movies')}
                                    description={t('libraries_opt_group_movies_description')}
                                    checked={!!config.EnableGroupingMoviesIntoCollections}
                                    onCheckedChange={(EnableGroupingMoviesIntoCollections) =>
                                        update({ EnableGroupingMoviesIntoCollections })
                                    }
                                />
                                <PolicySwitch
                                    label={t('libraries_opt_group_shows')}
                                    description={t('libraries_opt_group_shows_description')}
                                    checked={!!config.EnableGroupingShowsIntoCollections}
                                    onCheckedChange={(EnableGroupingShowsIntoCollections) =>
                                        update({ EnableGroupingShowsIntoCollections })
                                    }
                                />
                                <PolicySwitch
                                    label={t('libraries_opt_external_suggestions')}
                                    description={t(
                                        'libraries_opt_external_suggestions_description'
                                    )}
                                    checked={!!config.EnableExternalContentInSuggestions}
                                    onCheckedChange={(EnableExternalContentInSuggestions) =>
                                        update({ EnableExternalContentInSuggestions })
                                    }
                                />
                            </SwitchGroup>
                        </SettingsSection>
                    </>
                )}
            </ServerSettingsState>
        </div>
    );
};

export default AdminLibraryDisplayPage;

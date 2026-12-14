import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
    type ConfigPatch,
    useNamedConfiguration,
    useServerConfiguration,
    useServerLocalizationOptions,
    useUpdateNamedConfiguration,
    useUpdateServerConfiguration,
} from '@pelagica/core';
import type { ServerConfiguration } from '@jellyfin/sdk/lib/generated-client/models';
import { PolicySwitch } from './user/PolicySwitch';
import { ServerSettingsState } from './library/server/ServerSettingsState';
import {
    NumberField,
    PathField,
    SelectField,
    SettingsSection,
    SwitchGroup,
    TextAreaField,
    TextField,
} from './library/settings/shared';

const AdminGeneralPage = () => {
    const { t } = useTranslation('admin');
    const { data: config, isLoading, isError } = useServerConfiguration();
    const {
        data: branding,
        isLoading: brandingLoading,
        isError: brandingError,
    } = useNamedConfiguration('branding');
    const { data: languages } = useServerLocalizationOptions();
    const updateConfig = useUpdateServerConfiguration();
    const updateBranding = useUpdateNamedConfiguration('branding');

    const onError = () => toast.error(t('server_settings_save_failed'));
    const update = (patch: ConfigPatch<ServerConfiguration>) =>
        updateConfig.mutate(patch, { onError });

    const languageOptions = (languages ?? [])
        .filter((l) => l.Value)
        .map((l) => ({ value: l.Value!, label: l.Name ?? l.Value! }));
    if (config?.UICulture && !languageOptions.some((o) => o.value === config.UICulture)) {
        languageOptions.unshift({ value: config.UICulture, label: config.UICulture });
    }

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-2xl font-semibold">{t('general')}</h1>
            <ServerSettingsState
                isLoading={isLoading || brandingLoading}
                isError={isError || brandingError}
            >
                {config && branding && (
                    <>
                        <SettingsSection title={t('general_section_server')}>
                            <TextField
                                label={t('general_opt_server_name')}
                                description={t('general_opt_server_name_description')}
                                value={config.ServerName ?? ''}
                                onCommit={(name) => update({ ServerName: name.trim() })}
                            />
                            <SelectField
                                label={t('general_opt_language')}
                                description={t('general_opt_language_description')}
                                value={config.UICulture ?? ''}
                                options={languageOptions}
                                onValueChange={(UICulture) => update({ UICulture })}
                            />
                            <SwitchGroup>
                                <PolicySwitch
                                    label={t('general_opt_quick_connect')}
                                    description={t('general_opt_quick_connect_description')}
                                    checked={!!config.QuickConnectAvailable}
                                    onCheckedChange={(QuickConnectAvailable) =>
                                        update({ QuickConnectAvailable })
                                    }
                                />
                            </SwitchGroup>
                        </SettingsSection>

                        <SettingsSection
                            title={t('general_section_paths')}
                            description={t('general_paths_description')}
                        >
                            <PathField
                                label={t('general_opt_cache_path')}
                                description={t('general_opt_cache_path_description')}
                                value={config.CachePath ?? ''}
                                onCommit={(CachePath) => update({ CachePath })}
                            />
                            <PathField
                                label={t('general_opt_metadata_path')}
                                description={t('general_opt_metadata_path_description')}
                                value={config.MetadataPath ?? ''}
                                onCommit={(MetadataPath) => update({ MetadataPath })}
                            />
                        </SettingsSection>

                        <SettingsSection title={t('general_section_branding')}>
                            <TextAreaField
                                label={t('general_opt_login_disclaimer')}
                                description={t('general_opt_login_disclaimer_description')}
                                value={branding.LoginDisclaimer ?? ''}
                                onCommit={(LoginDisclaimer) =>
                                    updateBranding.mutate({ LoginDisclaimer }, { onError })
                                }
                            />
                            <SwitchGroup>
                                <PolicySwitch
                                    label={t('general_opt_splash_screen')}
                                    description={t('general_opt_splash_screen_description')}
                                    checked={!!branding.SplashscreenEnabled}
                                    onCheckedChange={(SplashscreenEnabled) =>
                                        updateBranding.mutate({ SplashscreenEnabled }, { onError })
                                    }
                                />
                            </SwitchGroup>
                        </SettingsSection>

                        <SettingsSection title={t('general_section_library_scanning')}>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <NumberField
                                    label={t('general_opt_monitor_delay')}
                                    description={t('general_opt_monitor_delay_description')}
                                    value={config.LibraryMonitorDelay ?? 60}
                                    onCommit={(LibraryMonitorDelay) =>
                                        update({ LibraryMonitorDelay })
                                    }
                                />
                                <NumberField
                                    label={t('general_opt_update_duration')}
                                    description={t('general_opt_update_duration_description')}
                                    value={config.LibraryUpdateDuration ?? 30}
                                    onCommit={(LibraryUpdateDuration) =>
                                        update({ LibraryUpdateDuration })
                                    }
                                />
                            </div>
                        </SettingsSection>

                        <SettingsSection
                            title={t('general_section_performance')}
                            description={t('general_performance_description')}
                        >
                            <NumberField
                                label={t('general_opt_scan_concurrency')}
                                description={t('general_opt_scan_concurrency_description')}
                                value={config.LibraryScanFanoutConcurrency ?? 0}
                                onCommit={(LibraryScanFanoutConcurrency) =>
                                    update({ LibraryScanFanoutConcurrency })
                                }
                            />
                            <NumberField
                                label={t('general_opt_refresh_concurrency')}
                                description={t('general_opt_refresh_concurrency_description')}
                                value={config.LibraryMetadataRefreshConcurrency ?? 0}
                                onCommit={(LibraryMetadataRefreshConcurrency) =>
                                    update({ LibraryMetadataRefreshConcurrency })
                                }
                            />
                            <NumberField
                                label={t('general_opt_image_encoding_limit')}
                                description={t('general_opt_image_encoding_limit_description')}
                                value={config.ParallelImageEncodingLimit ?? 0}
                                onCommit={(ParallelImageEncodingLimit) =>
                                    update({ ParallelImageEncodingLimit })
                                }
                            />
                        </SettingsSection>
                    </>
                )}
            </ServerSettingsState>
        </div>
    );
};

export default AdminGeneralPage;

import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { toast } from 'sonner';
import { useNamedConfiguration, useUpdateNamedConfiguration, useUsers } from '@pelagica/core';
import type { XbmcMetadataOptions } from '@jellyfin/sdk/lib/generated-client/models';
import { PolicySwitch } from './user/PolicySwitch';
import { LibrariesHeader } from './library/LibrariesHeader';
import { ServerSettingsState } from './library/server/ServerSettingsState';
import { SelectField, SettingsSection, SwitchGroup, TextField } from './library/settings/shared';
import { NONE } from './library/settings/features';

const AdminLibraryNfoPage = () => {
    const { t } = useTranslation('admin');
    const { data: nfo, isLoading, isError } = useNamedConfiguration('xbmcmetadata');
    const { data: users } = useUsers();
    const updateNfo = useUpdateNamedConfiguration('xbmcmetadata');

    const update = (patch: Partial<XbmcMetadataOptions>) =>
        updateNfo.mutate(patch, {
            onError: () => toast.error(t('server_settings_save_failed')),
        });

    const normalize = (id?: string | null) => id?.replace(/-/g, '').toLowerCase();
    const selectedUser =
        users?.find((user) => normalize(user.Id) === normalize(nfo?.UserId))?.Id ??
        (nfo?.UserId || NONE);

    const userOptions = [
        { value: NONE, label: t('libraries_nfo_user_none') },
        ...[...(users ?? [])]
            .sort((a, b) => (a.Name ?? '').localeCompare(b.Name ?? ''))
            .map((user) => ({ value: user.Id!, label: user.Name ?? user.Id! })),
    ];

    return (
        <div className="flex flex-col gap-6">
            <LibrariesHeader />
            <div className="flex gap-3 rounded-2xl border border-border bg-accent/40 p-3 text-sm">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
                <p className="text-muted-foreground">{t('libraries_nfo_notice')}</p>
            </div>
            <ServerSettingsState isLoading={isLoading} isError={isError}>
                {nfo && (
                    <SettingsSection title={t('libraries_section_nfo')}>
                        <SelectField
                            label={t('libraries_opt_nfo_user')}
                            description={t('libraries_opt_nfo_user_description')}
                            value={selectedUser}
                            options={userOptions}
                            onValueChange={(v) => update({ UserId: v === NONE ? null : v })}
                        />
                        <TextField
                            label={t('libraries_opt_nfo_date_format')}
                            description={t('libraries_opt_nfo_date_format_description')}
                            value={nfo.ReleaseDateFormat ?? ''}
                            onCommit={(ReleaseDateFormat) =>
                                update({ ReleaseDateFormat: ReleaseDateFormat.trim() })
                            }
                        />
                        <SwitchGroup>
                            <PolicySwitch
                                label={t('libraries_opt_nfo_image_paths')}
                                description={t('libraries_opt_nfo_image_paths_description')}
                                checked={!!nfo.SaveImagePathsInNfo}
                                onCheckedChange={(SaveImagePathsInNfo) =>
                                    update({ SaveImagePathsInNfo })
                                }
                            />
                            <PolicySwitch
                                label={t('libraries_opt_nfo_path_substitution')}
                                description={t('libraries_opt_nfo_path_substitution_description')}
                                checked={!!nfo.EnablePathSubstitution}
                                onCheckedChange={(EnablePathSubstitution) =>
                                    update({ EnablePathSubstitution })
                                }
                            />
                            <PolicySwitch
                                label={t('libraries_opt_nfo_extrathumbs')}
                                description={t('libraries_opt_nfo_extrathumbs_description')}
                                checked={!!nfo.EnableExtraThumbsDuplication}
                                onCheckedChange={(EnableExtraThumbsDuplication) =>
                                    update({ EnableExtraThumbsDuplication })
                                }
                            />
                        </SwitchGroup>
                    </SettingsSection>
                )}
            </ServerSettingsState>
        </div>
    );
};

export default AdminLibraryNfoPage;

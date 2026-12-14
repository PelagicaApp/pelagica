import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, ChevronDown, ListVideo, Plus, RadioTower } from 'lucide-react';
import { toast } from 'sonner';
import type {
    ListingsProviderInfo,
    LiveTvOptions,
    TunerHostInfo,
} from '@jellyfin/sdk/lib/generated-client/models';
import { type ConfigPatch, useDeleteListingProvider, useDeleteTunerHost } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PolicySwitch } from '../user/PolicySwitch';
import {
    NumberField,
    PathField,
    SelectField,
    SettingsSection,
    SwitchGroup,
    TextField,
} from '../library/settings/shared';
import { ConfigListRow, ConfirmDeleteButton } from './shared';
import { TunerDialog } from './TunerDialog';
import { XmlTvForm } from './XmlTvDialog';
import { SchedulesDirectForm } from './SchedulesDirectDialog';
import { ChannelMappingDialog } from './ChannelMappingDialog';
import {
    NEW_SCHEDULES_DIRECT,
    NEW_TUNER,
    NEW_XMLTV,
    isSchedulesDirect,
    tunerName,
    useTunerTypeLabel,
} from './liveTvConfig';

export interface LiveTvTabProps {
    config: LiveTvOptions;
    update: (patch: ConfigPatch<LiveTvOptions>) => void;
}

const AddButton = ({ label, onClick }: { label: string; onClick?: () => void }) => (
    <Button size="sm" variant="outline" onClick={onClick}>
        <Plus />
        {label}
    </Button>
);

export const TunersTab = ({ config }: Pick<LiveTvTabProps, 'config'>) => {
    const { t } = useTranslation('admin');
    const [editing, setEditing] = useState<TunerHostInfo | null>(null);
    const typeLabel = useTunerTypeLabel();
    const { mutate: remove, isPending: removing } = useDeleteTunerHost();
    const tuners = config.TunerHosts ?? [];

    return (
        <SettingsSection
            title={t('livetv_section_tuners')}
            description={t('livetv_tuners_description')}
        >
            {tuners.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('livetv_tuners_empty')}</p>
            ) : (
                <ul className="flex flex-col divide-y divide-border">
                    {tuners.map((tuner) => (
                        <ConfigListRow
                            key={tuner.Id}
                            icon={<RadioTower />}
                            title={tunerName(tuner)}
                            subtitle={[typeLabel(tuner.Type), tuner.FriendlyName && tuner.Url]
                                .filter(Boolean)
                                .join(' · ')}
                            onEdit={() => setEditing(tuner)}
                            deleteAction={
                                <ConfirmDeleteButton
                                    title={t('livetv_tuner_delete_title')}
                                    description={t('livetv_tuner_delete_description', {
                                        name: tunerName(tuner),
                                    })}
                                    isPending={removing}
                                    onConfirm={(close) =>
                                        remove(tuner.Id!, {
                                            onSuccess: () => {
                                                close();
                                                toast.success(t('livetv_tuner_deleted'));
                                            },
                                            onError: () =>
                                                toast.error(t('livetv_tuner_delete_failed')),
                                        })
                                    }
                                />
                            }
                        />
                    ))}
                </ul>
            )}
            <div>
                <AddButton label={t('livetv_tuner_add')} onClick={() => setEditing(NEW_TUNER)} />
            </div>
            <TunerDialog tuner={editing} onOpenChange={(open) => !open && setEditing(null)} />
        </SettingsSection>
    );
};

export const GuideProvidersTab = ({ config }: Pick<LiveTvTabProps, 'config'>) => {
    const { t } = useTranslation('admin');
    const [editing, setEditing] = useState<ListingsProviderInfo | null>(null);
    const [mapping, setMapping] = useState<ListingsProviderInfo | null>(null);
    const { mutate: remove, isPending: removing } = useDeleteListingProvider();
    const providers = config.ListingProviders ?? [];
    const tuners = config.TunerHosts ?? [];

    const providerTitle = (provider: ListingsProviderInfo) =>
        isSchedulesDirect(provider) ? t('livetv_provider_sd') : t('livetv_provider_xmltv');
    const providerSubtitle = (provider: ListingsProviderInfo) =>
        isSchedulesDirect(provider)
            ? [provider.Username, provider.ListingsId].filter(Boolean).join(' · ')
            : (provider.Path ?? '');

    const close = () => setEditing(null);

    return (
        <SettingsSection
            title={t('livetv_section_providers')}
            description={t('livetv_providers_description')}
        >
            {providers.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('livetv_providers_empty')}</p>
            ) : (
                <ul className="flex flex-col divide-y divide-border">
                    {providers.map((provider) => (
                        <ConfigListRow
                            key={provider.Id}
                            icon={<ListVideo />}
                            title={providerTitle(provider)}
                            subtitle={providerSubtitle(provider)}
                            onEdit={() => setEditing(provider)}
                            actions={
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="rounded-full text-muted-foreground"
                                    onClick={() => setMapping(provider)}
                                >
                                    <ArrowLeftRight />
                                    <span className="hidden sm:inline">
                                        {t('livetv_mapping_open')}
                                    </span>
                                </Button>
                            }
                            deleteAction={
                                <ConfirmDeleteButton
                                    title={t('livetv_provider_delete_title')}
                                    description={t('livetv_provider_delete_description', {
                                        name: providerSubtitle(provider) || providerTitle(provider),
                                    })}
                                    isPending={removing}
                                    onConfirm={(closeConfirm) =>
                                        remove(provider.Id!, {
                                            onSuccess: () => {
                                                closeConfirm();
                                                toast.success(t('livetv_provider_deleted'));
                                            },
                                            onError: () =>
                                                toast.error(t('livetv_provider_delete_failed')),
                                        })
                                    }
                                />
                            }
                        />
                    ))}
                </ul>
            )}
            <div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="outline">
                            <Plus />
                            {t('livetv_provider_add')}
                            <ChevronDown />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                        <DropdownMenuItem onSelect={() => setEditing(NEW_XMLTV)}>
                            {t('livetv_provider_xmltv')}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setEditing(NEW_SCHEDULES_DIRECT)}>
                            {t('livetv_provider_sd')}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <Dialog open={!!editing} onOpenChange={(open) => !open && close()}>
                <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                    {editing &&
                        (isSchedulesDirect(editing) ? (
                            <SchedulesDirectForm
                                key={editing.Id ?? 'new'}
                                initial={editing}
                                tuners={tuners}
                                onDone={close}
                            />
                        ) : (
                            <XmlTvForm
                                key={editing.Id ?? 'new'}
                                initial={editing}
                                tuners={tuners}
                                onDone={close}
                            />
                        ))}
                </DialogContent>
            </Dialog>
            <ChannelMappingDialog
                provider={mapping}
                providerName={mapping ? providerTitle(mapping) : ''}
                onOpenChange={(open) => !open && setMapping(null)}
            />
        </SettingsSection>
    );
};

const AUTO = 'auto';
const GUIDE_DAYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const SECONDS_PER_MINUTE = 60;

export const RecordingsTab = ({ config, update }: LiveTvTabProps) => {
    const { t } = useTranslation('admin');
    return (
        <>
            <SettingsSection title={t('livetv_section_guide')}>
                <SelectField
                    label={t('livetv_opt_guide_days')}
                    description={t('livetv_opt_guide_days_description')}
                    value={config.GuideDays ? String(config.GuideDays) : AUTO}
                    options={[
                        { value: AUTO, label: t('livetv_guide_days_auto') },
                        ...GUIDE_DAYS.map((days) => ({
                            value: String(days),
                            label: t('livetv_guide_days_count', { count: days }),
                        })),
                    ]}
                    onValueChange={(value) =>
                        update({ GuideDays: value === AUTO ? null : Number(value) })
                    }
                />
            </SettingsSection>

            <SettingsSection
                title={t('livetv_section_recording_paths')}
                description={t('livetv_recording_paths_description')}
            >
                <PathField
                    label={t('livetv_opt_recording_path')}
                    description={t('livetv_opt_recording_path_description')}
                    value={config.RecordingPath ?? ''}
                    onCommit={(RecordingPath) => update({ RecordingPath })}
                />
                <PathField
                    label={t('livetv_opt_movie_recording_path')}
                    description={t('livetv_opt_movie_recording_path_description')}
                    value={config.MovieRecordingPath ?? ''}
                    onCommit={(MovieRecordingPath) => update({ MovieRecordingPath })}
                />
                <PathField
                    label={t('livetv_opt_series_recording_path')}
                    description={t('livetv_opt_series_recording_path_description')}
                    value={config.SeriesRecordingPath ?? ''}
                    onCommit={(SeriesRecordingPath) => update({ SeriesRecordingPath })}
                />
                <SwitchGroup>
                    <PolicySwitch
                        label={t('livetv_opt_recording_subfolders')}
                        description={t('livetv_opt_recording_subfolders_description')}
                        checked={!!config.EnableRecordingSubfolders}
                        onCheckedChange={(EnableRecordingSubfolders) =>
                            update({ EnableRecordingSubfolders })
                        }
                    />
                </SwitchGroup>
            </SettingsSection>

            <SettingsSection
                title={t('livetv_section_padding')}
                description={t('livetv_padding_description')}
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <NumberField
                        label={t('livetv_opt_pre_padding')}
                        description={t('livetv_opt_pre_padding_description')}
                        value={Math.floor((config.PrePaddingSeconds ?? 0) / SECONDS_PER_MINUTE)}
                        onCommit={(minutes) =>
                            update({ PrePaddingSeconds: minutes * SECONDS_PER_MINUTE })
                        }
                    />
                    <NumberField
                        label={t('livetv_opt_post_padding')}
                        description={t('livetv_opt_post_padding_description')}
                        value={Math.floor((config.PostPaddingSeconds ?? 0) / SECONDS_PER_MINUTE)}
                        onCommit={(minutes) =>
                            update({ PostPaddingSeconds: minutes * SECONDS_PER_MINUTE })
                        }
                    />
                </div>
            </SettingsSection>

            <SettingsSection
                title={t('livetv_section_post_processing')}
                description={t('livetv_post_processing_description')}
            >
                <TextField
                    label={t('livetv_opt_post_processor')}
                    description={t('livetv_opt_post_processor_description')}
                    value={config.RecordingPostProcessor ?? ''}
                    onCommit={(value) => update({ RecordingPostProcessor: value.trim() || null })}
                />
                <TextField
                    label={t('livetv_opt_post_processor_args')}
                    description={t('livetv_opt_post_processor_args_description')}
                    value={config.RecordingPostProcessorArguments ?? ''}
                    onCommit={(value) =>
                        update({ RecordingPostProcessorArguments: value.trim() || null })
                    }
                />
                <SwitchGroup>
                    <PolicySwitch
                        label={t('livetv_opt_save_nfo')}
                        description={t('livetv_opt_save_nfo_description')}
                        checked={!!config.SaveRecordingNFO}
                        onCheckedChange={(SaveRecordingNFO) => update({ SaveRecordingNFO })}
                    />
                    <PolicySwitch
                        label={t('livetv_opt_save_images')}
                        description={t('livetv_opt_save_images_description')}
                        checked={!!config.SaveRecordingImages}
                        onCheckedChange={(SaveRecordingImages) => update({ SaveRecordingImages })}
                    />
                    <PolicySwitch
                        label={t('livetv_opt_original_audio')}
                        description={t('livetv_opt_original_audio_description')}
                        checked={!!config.EnableOriginalAudioWithEncodedRecordings}
                        onCheckedChange={(EnableOriginalAudioWithEncodedRecordings) =>
                            update({ EnableOriginalAudioWithEncodedRecordings })
                        }
                    />
                </SwitchGroup>
            </SettingsSection>
        </>
    );
};

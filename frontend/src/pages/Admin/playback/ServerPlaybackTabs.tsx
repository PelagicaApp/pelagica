import { useTranslation } from 'react-i18next';
import type { ConfigPatch } from '@pelagica/core';
import type {
    ProcessPriorityClass,
    ServerConfiguration,
    TrickplayOptions,
    TrickplayScanBehavior,
} from '@jellyfin/sdk/lib/generated-client/models';
import { PolicySwitch } from '../user/PolicySwitch';
import {
    NumberField,
    SelectField,
    SettingsSection,
    SwitchGroup,
    TextField,
} from '../library/settings/shared';

export interface ServerPlaybackTabProps {
    config: ServerConfiguration;
    update: (patch: ConfigPatch<ServerConfiguration>) => void;
}

export const ResumeTab = ({ config, update }: ServerPlaybackTabProps) => {
    const { t } = useTranslation('admin');
    return (
        <>
            <SettingsSection
                title={t('playback_section_resume_video')}
                description={t('playback_resume_description')}
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <NumberField
                        label={t('playback_opt_min_resume_pct')}
                        description={t('playback_opt_min_resume_pct_description')}
                        value={config.MinResumePct ?? 5}
                        max={100}
                        onCommit={(MinResumePct) => update({ MinResumePct })}
                    />
                    <NumberField
                        label={t('playback_opt_max_resume_pct')}
                        description={t('playback_opt_max_resume_pct_description')}
                        value={config.MaxResumePct ?? 90}
                        max={100}
                        onCommit={(MaxResumePct) => update({ MaxResumePct })}
                    />
                </div>
                <NumberField
                    label={t('playback_opt_min_resume_duration')}
                    description={t('playback_opt_min_resume_duration_description')}
                    value={config.MinResumeDurationSeconds ?? 300}
                    onCommit={(MinResumeDurationSeconds) => update({ MinResumeDurationSeconds })}
                />
            </SettingsSection>
            <SettingsSection title={t('playback_section_resume_audiobook')}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <NumberField
                        label={t('playback_opt_min_audiobook_resume')}
                        description={t('playback_opt_min_audiobook_resume_description')}
                        value={config.MinAudiobookResume ?? 5}
                        onCommit={(MinAudiobookResume) => update({ MinAudiobookResume })}
                    />
                    <NumberField
                        label={t('playback_opt_max_audiobook_resume')}
                        description={t('playback_opt_max_audiobook_resume_description')}
                        value={config.MaxAudiobookResume ?? 5}
                        onCommit={(MaxAudiobookResume) => update({ MaxAudiobookResume })}
                    />
                </div>
            </SettingsSection>
        </>
    );
};

const BPS_PER_MBPS = 1_000_000;

export const StreamingTab = ({ config, update }: ServerPlaybackTabProps) => {
    const { t } = useTranslation('admin');
    return (
        <SettingsSection title={t('playback_section_streaming')}>
            <NumberField
                label={t('playback_opt_remote_bitrate')}
                description={t('playback_opt_remote_bitrate_description')}
                value={(config.RemoteClientBitrateLimit ?? 0) / BPS_PER_MBPS}
                decimal
                onCommit={(mbps) =>
                    update({ RemoteClientBitrateLimit: Math.round(mbps * BPS_PER_MBPS) })
                }
            />
        </SettingsSection>
    );
};

const SCAN_BEHAVIORS: TrickplayScanBehavior[] = ['NonBlocking', 'Blocking'];
const PROCESS_PRIORITIES: ProcessPriorityClass[] = [
    'High',
    'AboveNormal',
    'Normal',
    'BelowNormal',
    'Idle',
];

/** Parses "320, 640" into [320, 640]; null if any entry isn't a positive whole number. */
const parseResolutions = (raw: string) => {
    const parts = raw
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
    const numbers = parts.map(Number);
    return numbers.every((n) => Number.isInteger(n) && n > 0) ? numbers : null;
};

export const TrickplayTab = ({ config, update }: ServerPlaybackTabProps) => {
    const { t } = useTranslation('admin');
    const options = config.TrickplayOptions ?? {};
    const set = (patch: Partial<TrickplayOptions>) =>
        update((current) => ({ TrickplayOptions: { ...current.TrickplayOptions, ...patch } }));

    return (
        <>
            <SettingsSection title={t('playback_section_trickplay_processing')}>
                <SwitchGroup>
                    <PolicySwitch
                        label={t('playback_opt_trickplay_hw_decoding')}
                        description={t('playback_opt_trickplay_hw_decoding_description')}
                        checked={!!options.EnableHwAcceleration}
                        onCheckedChange={(EnableHwAcceleration) => set({ EnableHwAcceleration })}
                    />
                    <PolicySwitch
                        label={t('playback_opt_trickplay_hw_encoding')}
                        description={t('playback_opt_trickplay_hw_encoding_description')}
                        checked={!!options.EnableHwEncoding}
                        disabled={!options.EnableHwAcceleration}
                        onCheckedChange={(EnableHwEncoding) => set({ EnableHwEncoding })}
                    />
                    <PolicySwitch
                        label={t('playback_opt_trickplay_keyframes')}
                        description={t('playback_opt_trickplay_keyframes_description')}
                        checked={!!options.EnableKeyFrameOnlyExtraction}
                        onCheckedChange={(EnableKeyFrameOnlyExtraction) =>
                            set({ EnableKeyFrameOnlyExtraction })
                        }
                    />
                </SwitchGroup>
                <SelectField
                    label={t('playback_opt_trickplay_scan_behavior')}
                    description={t('playback_opt_trickplay_scan_behavior_description')}
                    value={options.ScanBehavior ?? 'NonBlocking'}
                    options={SCAN_BEHAVIORS.map((value) => ({
                        value,
                        label: t(`playback_trickplay_scan_${value}`),
                    }))}
                    onValueChange={(v) => set({ ScanBehavior: v as TrickplayScanBehavior })}
                />
                <SelectField
                    label={t('playback_opt_trickplay_priority')}
                    description={t('playback_opt_trickplay_priority_description')}
                    value={options.ProcessPriority ?? 'BelowNormal'}
                    options={PROCESS_PRIORITIES.map((value) => ({
                        value,
                        label: t(`playback_priority_${value}`),
                    }))}
                    onValueChange={(v) => set({ ProcessPriority: v as ProcessPriorityClass })}
                />
                <NumberField
                    label={t('playback_opt_trickplay_threads')}
                    description={t('playback_opt_trickplay_threads_description')}
                    value={options.ProcessThreads ?? 1}
                    onCommit={(ProcessThreads) => set({ ProcessThreads })}
                />
            </SettingsSection>

            <SettingsSection title={t('playback_section_trickplay_images')}>
                <NumberField
                    label={t('playback_opt_trickplay_interval')}
                    description={t('playback_opt_trickplay_interval_description')}
                    value={options.Interval ?? 10000}
                    min={1}
                    onCommit={(Interval) => set({ Interval })}
                />
                <TextField
                    label={t('playback_opt_trickplay_widths')}
                    description={t('playback_opt_trickplay_widths_description')}
                    value={(options.WidthResolutions ?? []).join(', ')}
                    onCommit={(raw) => {
                        const WidthResolutions = parseResolutions(raw);
                        if (WidthResolutions) set({ WidthResolutions });
                    }}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                    <NumberField
                        label={t('playback_opt_trickplay_tile_width')}
                        description={t('playback_opt_trickplay_tile_width_description')}
                        value={options.TileWidth ?? 10}
                        min={1}
                        onCommit={(TileWidth) => set({ TileWidth })}
                    />
                    <NumberField
                        label={t('playback_opt_trickplay_tile_height')}
                        description={t('playback_opt_trickplay_tile_height_description')}
                        value={options.TileHeight ?? 10}
                        min={1}
                        onCommit={(TileHeight) => set({ TileHeight })}
                    />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <NumberField
                        label={t('playback_opt_trickplay_jpeg_quality')}
                        description={t('playback_opt_trickplay_jpeg_quality_description')}
                        value={options.JpegQuality ?? 90}
                        min={1}
                        max={100}
                        onCommit={(JpegQuality) => set({ JpegQuality })}
                    />
                    <NumberField
                        label={t('playback_opt_trickplay_qscale')}
                        description={t('playback_opt_trickplay_qscale_description')}
                        value={options.Qscale ?? 4}
                        min={2}
                        max={31}
                        onCommit={(Qscale) => set({ Qscale })}
                    />
                </div>
            </SettingsSection>
        </>
    );
};

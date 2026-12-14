import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
    type ConfigPatch,
    useNamedConfiguration,
    useUpdateNamedConfiguration,
} from '@pelagica/core';
import type {
    DeinterlaceMethod,
    DownMixStereoAlgorithms,
    EncoderPreset,
    EncodingOptions,
    HardwareAccelerationType,
    TonemappingAlgorithm,
    TonemappingMode,
    TonemappingRange,
} from '@jellyfin/sdk/lib/generated-client/models';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { PolicySwitch } from '../user/PolicySwitch';
import { ServerSettingsState } from '../library/server/ServerSettingsState';
import {
    NumberField,
    PathField,
    SelectField,
    SettingsSection,
    SwitchGroup,
    TextField,
} from '../library/settings/shared';
import {
    HARDWARE_ACCELERATION_LABELS,
    HARDWARE_ACCELERATIONS,
    HARDWARE_DECODING_CODECS,
    hardwareFeatures,
} from './hardware';

const ENCODER_PRESETS: EncoderPreset[] = [
    'auto',
    'veryslow',
    'slower',
    'slow',
    'medium',
    'fast',
    'faster',
    'veryfast',
    'superfast',
    'ultrafast',
];
const DEINTERLACE_METHODS: { value: DeinterlaceMethod; label: string }[] = [
    { value: 'yadif', label: 'YADIF' },
    { value: 'bwdif', label: 'BWDIF' },
];
const DOWNMIX_ALGORITHMS: DownMixStereoAlgorithms[] = [
    'None',
    'Dave750',
    'NightmodeDialogue',
    'Rfc7845',
    'Ac4',
];
const TONEMAPPING_ALGORITHMS: { value: TonemappingAlgorithm; label: string }[] = [
    { value: 'none', label: '' },
    { value: 'clip', label: 'Clip' },
    { value: 'linear', label: 'Linear' },
    { value: 'gamma', label: 'Gamma' },
    { value: 'reinhard', label: 'Reinhard' },
    { value: 'hable', label: 'Hable' },
    { value: 'mobius', label: 'Möbius' },
    { value: 'bt2390', label: 'BT.2390' },
];
/** Jellyfin rejects shorter segment retention times. */
const MIN_SEGMENT_KEEP_SECONDS = 120;

type BooleanOption = {
    [K in keyof EncodingOptions]-?: EncodingOptions[K] extends boolean | undefined ? K : never;
}[keyof EncodingOptions];

const TONEMAPPING_MODES: TonemappingMode[] = ['auto', 'max', 'rgb', 'lum', 'itp'];
const TONEMAPPING_RANGES: TonemappingRange[] = ['auto', 'tv', 'pc'];

const Toggle = ({
    name,
    options,
    update,
    disabled,
}: {
    name: BooleanOption;
    options: EncodingOptions;
    update: (patch: ConfigPatch<EncodingOptions>) => void;
    disabled?: boolean;
}) => {
    const { t } = useTranslation('admin');
    const key = `playback_opt_${name}`;
    return (
        <PolicySwitch
            label={t(key)}
            description={t(`${key}_description`, { defaultValue: '' }) || undefined}
            checked={!!options[name]}
            disabled={disabled}
            onCheckedChange={(checked) => update({ [name]: checked } as Partial<EncodingOptions>)}
        />
    );
};

export const TranscodingTab = () => {
    const { t } = useTranslation('admin');
    const { data: options, isLoading, isError } = useNamedConfiguration('encoding');
    const updateEncoding = useUpdateNamedConfiguration('encoding');
    const update = (patch: ConfigPatch<EncodingOptions>) =>
        updateEncoding.mutate(patch, {
            onError: () => toast.error(t('server_settings_save_failed')),
        });

    const accel = options?.HardwareAccelerationType ?? 'none';
    const hw = hardwareFeatures(accel);
    const codecs = HARDWARE_DECODING_CODECS.filter((c) => c.types.includes(accel));
    const toggle = (name: BooleanOption, disabled?: boolean) =>
        options && <Toggle name={name} options={options} update={update} disabled={disabled} />;

    return (
        <ServerSettingsState isLoading={isLoading} isError={isError}>
            {options && (
                <>
                    <SettingsSection
                        title={t('playback_section_hardware')}
                        description={t('playback_hardware_description')}
                    >
                        <SelectField
                            label={t('playback_opt_hardware_acceleration')}
                            value={accel}
                            options={HARDWARE_ACCELERATIONS.map((value) => ({
                                value,
                                label:
                                    value === 'none'
                                        ? t('playback_none')
                                        : HARDWARE_ACCELERATION_LABELS[value],
                            }))}
                            onValueChange={(v) =>
                                update({ HardwareAccelerationType: v as HardwareAccelerationType })
                            }
                        />
                        {hw.vaapiDevice && (
                            <TextField
                                label={t('playback_opt_vaapi_device')}
                                description={t('playback_opt_vaapi_device_description')}
                                value={options.VaapiDevice ?? ''}
                                onCommit={(VaapiDevice) =>
                                    update({ VaapiDevice: VaapiDevice.trim() })
                                }
                            />
                        )}
                        {hw.qsvDevice && (
                            <TextField
                                label={t('playback_opt_qsv_device')}
                                description={t('playback_opt_qsv_device_description')}
                                value={options.QsvDevice ?? ''}
                                onCommit={(QsvDevice) => update({ QsvDevice: QsvDevice.trim() })}
                            />
                        )}
                        {codecs.length > 0 && (
                            <div className="flex flex-col gap-2">
                                <h3 className="text-sm font-medium">
                                    {t('playback_hardware_decoding')}
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2.5">
                                    {codecs.map(({ codec, label }) => {
                                        const id = `hw-decode-${codec}`;
                                        return (
                                            <div key={codec} className="flex items-center gap-2">
                                                <Checkbox
                                                    id={id}
                                                    checked={
                                                        options.HardwareDecodingCodecs?.includes(
                                                            codec
                                                        ) ?? false
                                                    }
                                                    onCheckedChange={(checked) =>
                                                        update((current) => {
                                                            const rest = (
                                                                current.HardwareDecodingCodecs ?? []
                                                            ).filter((c) => c !== codec);
                                                            return {
                                                                HardwareDecodingCodecs:
                                                                    checked === true
                                                                        ? [...rest, codec]
                                                                        : rest,
                                                            };
                                                        })
                                                    }
                                                />
                                                <Label htmlFor={id} className="text-sm font-normal">
                                                    {label}
                                                </Label>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                        {(hw.tenBitDecoding ||
                            hw.hevcRext ||
                            hw.enhancedNvdec ||
                            hw.systemNativeDecoder) && (
                            <SwitchGroup>
                                {hw.tenBitDecoding && toggle('EnableDecodingColorDepth10Hevc')}
                                {hw.tenBitDecoding && toggle('EnableDecodingColorDepth10Vp9')}
                                {hw.hevcRext && toggle('EnableDecodingColorDepth10HevcRext')}
                                {hw.hevcRext && toggle('EnableDecodingColorDepth12HevcRext')}
                                {hw.enhancedNvdec && toggle('EnableEnhancedNvdecDecoder')}
                                {hw.systemNativeDecoder && toggle('PreferSystemNativeHwDecoder')}
                            </SwitchGroup>
                        )}
                    </SettingsSection>

                    <SettingsSection title={t('playback_section_encoding')}>
                        <SwitchGroup>
                            {hw.hardware && toggle('EnableHardwareEncoding')}
                            {hw.intelLowPower && toggle('EnableIntelLowPowerH264HwEncoder')}
                            {hw.intelLowPower && toggle('EnableIntelLowPowerHevcHwEncoder')}
                            {toggle('AllowHevcEncoding')}
                            {toggle('AllowAv1Encoding')}
                        </SwitchGroup>
                    </SettingsSection>

                    {hw.tonemapping && (
                        <SettingsSection
                            title={t('playback_section_tonemapping')}
                            description={t('playback_tonemapping_description')}
                        >
                            {hw.vppTonemapping && (
                                <>
                                    <SwitchGroup>{toggle('EnableVppTonemapping')}</SwitchGroup>
                                    {options.EnableVppTonemapping && (
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <NumberField
                                                label={t('playback_opt_vpp_brightness')}
                                                description={t(
                                                    'playback_opt_vpp_brightness_description'
                                                )}
                                                value={options.VppTonemappingBrightness ?? 16}
                                                decimal
                                                max={100}
                                                onCommit={(VppTonemappingBrightness) =>
                                                    update({ VppTonemappingBrightness })
                                                }
                                            />
                                            <NumberField
                                                label={t('playback_opt_vpp_contrast')}
                                                description={t(
                                                    'playback_opt_vpp_contrast_description'
                                                )}
                                                value={options.VppTonemappingContrast ?? 1}
                                                decimal
                                                max={10}
                                                onCommit={(VppTonemappingContrast) =>
                                                    update({ VppTonemappingContrast })
                                                }
                                            />
                                        </div>
                                    )}
                                </>
                            )}
                            <SwitchGroup>
                                {hw.videoToolboxTonemapping &&
                                    toggle('EnableVideoToolboxTonemapping')}
                                {toggle('EnableTonemapping')}
                            </SwitchGroup>
                            {options.EnableTonemapping && (
                                <>
                                    <SelectField
                                        label={t('playback_opt_tonemapping_algorithm')}
                                        value={options.TonemappingAlgorithm ?? 'bt2390'}
                                        options={TONEMAPPING_ALGORITHMS.map(({ value, label }) => ({
                                            value,
                                            label: label || t('playback_none'),
                                        }))}
                                        onValueChange={(v) =>
                                            update({
                                                TonemappingAlgorithm: v as TonemappingAlgorithm,
                                            })
                                        }
                                    />
                                    <SelectField
                                        label={t('playback_opt_tonemapping_mode')}
                                        description={t('playback_opt_tonemapping_mode_description')}
                                        value={options.TonemappingMode ?? 'auto'}
                                        options={TONEMAPPING_MODES.map((value) => ({
                                            value,
                                            label:
                                                value === 'auto'
                                                    ? t('playback_auto')
                                                    : value.toUpperCase(),
                                        }))}
                                        onValueChange={(v) =>
                                            update({ TonemappingMode: v as TonemappingMode })
                                        }
                                    />
                                    <SelectField
                                        label={t('playback_opt_tonemapping_range')}
                                        description={t(
                                            'playback_opt_tonemapping_range_description'
                                        )}
                                        value={options.TonemappingRange ?? 'auto'}
                                        options={TONEMAPPING_RANGES.map((value) => ({
                                            value,
                                            label:
                                                value === 'auto'
                                                    ? t('playback_auto')
                                                    : value.toUpperCase(),
                                        }))}
                                        onValueChange={(v) =>
                                            update({ TonemappingRange: v as TonemappingRange })
                                        }
                                    />
                                    <div className="grid gap-4 sm:grid-cols-3">
                                        <NumberField
                                            label={t('playback_opt_tonemapping_desat')}
                                            description={t(
                                                'playback_opt_tonemapping_desat_description'
                                            )}
                                            value={options.TonemappingDesat ?? 0}
                                            decimal
                                            onCommit={(TonemappingDesat) =>
                                                update({ TonemappingDesat })
                                            }
                                        />
                                        <NumberField
                                            label={t('playback_opt_tonemapping_peak')}
                                            description={t(
                                                'playback_opt_tonemapping_peak_description'
                                            )}
                                            value={options.TonemappingPeak ?? 100}
                                            decimal
                                            onCommit={(TonemappingPeak) =>
                                                update({ TonemappingPeak })
                                            }
                                        />
                                        <NumberField
                                            label={t('playback_opt_tonemapping_param')}
                                            description={t(
                                                'playback_opt_tonemapping_param_description'
                                            )}
                                            value={options.TonemappingParam ?? 0}
                                            decimal
                                            onCommit={(TonemappingParam) =>
                                                update({ TonemappingParam })
                                            }
                                        />
                                    </div>
                                </>
                            )}
                        </SettingsSection>
                    )}

                    <SettingsSection title={t('playback_section_quality')}>
                        <SelectField
                            label={t('playback_opt_encoder_preset')}
                            description={t('playback_opt_encoder_preset_description')}
                            value={options.EncoderPreset ?? 'auto'}
                            options={ENCODER_PRESETS.map((value) => ({
                                value,
                                label: value === 'auto' ? t('playback_auto') : value,
                            }))}
                            onValueChange={(v) => update({ EncoderPreset: v as EncoderPreset })}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <NumberField
                                label={t('playback_opt_h264_crf')}
                                value={options.H264Crf ?? 23}
                                max={51}
                                onCommit={(H264Crf) => update({ H264Crf })}
                            />
                            <NumberField
                                label={t('playback_opt_h265_crf')}
                                value={options.H265Crf ?? 28}
                                max={51}
                                onCommit={(H265Crf) => update({ H265Crf })}
                            />
                        </div>
                        <p className="text-xs text-muted-foreground -mt-2">
                            {t('playback_crf_description')}
                        </p>
                        <NumberField
                            label={t('playback_opt_thread_count')}
                            description={t('playback_opt_thread_count_description')}
                            value={options.EncodingThreadCount ?? -1}
                            min={-1}
                            onCommit={(EncodingThreadCount) => update({ EncodingThreadCount })}
                        />
                        <SelectField
                            label={t('playback_opt_deinterlace_method')}
                            value={options.DeinterlaceMethod ?? 'yadif'}
                            options={DEINTERLACE_METHODS}
                            onValueChange={(v) =>
                                update({ DeinterlaceMethod: v as DeinterlaceMethod })
                            }
                        />
                        <SwitchGroup>{toggle('DeinterlaceDoubleRate')}</SwitchGroup>
                    </SettingsSection>

                    <SettingsSection title={t('playback_section_audio')}>
                        <NumberField
                            label={t('playback_opt_downmix_boost')}
                            description={t('playback_opt_downmix_boost_description')}
                            value={options.DownMixAudioBoost ?? 2}
                            decimal
                            onCommit={(DownMixAudioBoost) => update({ DownMixAudioBoost })}
                        />
                        <SelectField
                            label={t('playback_opt_downmix_algorithm')}
                            description={t('playback_opt_downmix_algorithm_description')}
                            value={options.DownMixStereoAlgorithm ?? 'None'}
                            options={DOWNMIX_ALGORITHMS.map((value) => ({
                                value,
                                label: t(`playback_downmix_${value}`),
                            }))}
                            onValueChange={(v) =>
                                update({ DownMixStereoAlgorithm: v as DownMixStereoAlgorithms })
                            }
                        />
                        <SwitchGroup>{toggle('EnableAudioVbr')}</SwitchGroup>
                    </SettingsSection>

                    <SettingsSection title={t('playback_section_files')}>
                        {options.EncoderAppPathDisplay && (
                            <div className="flex flex-col gap-1">
                                <span className="text-sm font-medium">
                                    {t('playback_ffmpeg_path')}
                                </span>
                                <code className="text-xs text-muted-foreground break-all">
                                    {options.EncoderAppPathDisplay}
                                </code>
                            </div>
                        )}
                        <PathField
                            label={t('playback_opt_transcode_path')}
                            description={t('playback_opt_transcode_path_description')}
                            value={options.TranscodingTempPath ?? ''}
                            onCommit={(TranscodingTempPath) => update({ TranscodingTempPath })}
                        />
                        <PathField
                            label={t('playback_opt_fallback_font_path')}
                            description={t('playback_opt_fallback_font_path_description')}
                            value={options.FallbackFontPath ?? ''}
                            onCommit={(FallbackFontPath) => update({ FallbackFontPath })}
                        />
                        <SwitchGroup>
                            {toggle('EnableFallbackFont', !options.FallbackFontPath)}
                        </SwitchGroup>
                        <NumberField
                            label={t('playback_opt_muxing_queue')}
                            description={t('playback_opt_muxing_queue_description')}
                            value={options.MaxMuxingQueueSize ?? 2048}
                            min={1}
                            onCommit={(MaxMuxingQueueSize) => update({ MaxMuxingQueueSize })}
                        />
                    </SettingsSection>

                    <SettingsSection title={t('playback_section_transcode_behavior')}>
                        <SwitchGroup>
                            {toggle('EnableSubtitleExtraction')}
                            {toggle('EnableThrottling')}
                        </SwitchGroup>
                        {options.EnableThrottling && (
                            <NumberField
                                label={t('playback_opt_throttle_delay')}
                                description={t('playback_opt_throttle_delay_description')}
                                value={options.ThrottleDelaySeconds ?? 180}
                                min={10}
                                onCommit={(ThrottleDelaySeconds) =>
                                    update({ ThrottleDelaySeconds })
                                }
                            />
                        )}
                        <SwitchGroup>{toggle('EnableSegmentDeletion')}</SwitchGroup>
                        {options.EnableSegmentDeletion && (
                            <NumberField
                                label={t('playback_opt_segment_keep')}
                                description={t('playback_opt_segment_keep_description')}
                                value={options.SegmentKeepSeconds ?? 720}
                                min={MIN_SEGMENT_KEEP_SECONDS}
                                onCommit={(SegmentKeepSeconds) => update({ SegmentKeepSeconds })}
                            />
                        )}
                    </SettingsSection>
                </>
            )}
        </ServerSettingsState>
    );
};

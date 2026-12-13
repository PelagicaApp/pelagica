import type { HardwareAccelerationType } from '@jellyfin/sdk/lib/generated-client/models';

type Accel = HardwareAccelerationType;

export const HARDWARE_ACCELERATIONS: Accel[] = [
    'none',
    'amf',
    'qsv',
    'nvenc',
    'vaapi',
    'videotoolbox',
    'rkmpp',
    'v4l2m2m',
];

export const HARDWARE_ACCELERATION_LABELS: Record<Accel, string> = {
    none: '',
    amf: 'AMD AMF',
    qsv: 'Intel QuickSync (QSV)',
    nvenc: 'NVIDIA NVENC',
    vaapi: 'Video Acceleration API (VA-API)',
    videotoolbox: 'Apple VideoToolBox',
    rkmpp: 'Rockchip MPP (RKMPP)',
    v4l2m2m: 'Video4Linux2 (V4L2)',
};

const ALL_HW: Accel[] = ['amf', 'qsv', 'nvenc', 'vaapi', 'videotoolbox', 'rkmpp', 'v4l2m2m'];

export const HARDWARE_DECODING_CODECS: { codec: string; label: string; types: Accel[] }[] = [
    { codec: 'h264', label: 'H264', types: ALL_HW },
    { codec: 'hevc', label: 'HEVC', types: ALL_HW },
    {
        codec: 'mpeg2video',
        label: 'MPEG2',
        types: ['amf', 'qsv', 'nvenc', 'vaapi', 'rkmpp', 'v4l2m2m'],
    },
    { codec: 'vc1', label: 'VC1', types: ['amf', 'qsv', 'nvenc', 'vaapi', 'rkmpp', 'v4l2m2m'] },
    {
        codec: 'vp8',
        label: 'VP8',
        types: ['qsv', 'nvenc', 'vaapi', 'videotoolbox', 'rkmpp', 'v4l2m2m'],
    },
    {
        codec: 'vp9',
        label: 'VP9',
        types: ['amf', 'qsv', 'nvenc', 'vaapi', 'videotoolbox', 'rkmpp', 'v4l2m2m'],
    },
    {
        codec: 'av1',
        label: 'AV1',
        types: ['amf', 'qsv', 'nvenc', 'vaapi', 'videotoolbox', 'rkmpp'],
    },
];

const supports = (types: Accel[]) => (accel: Accel) => types.includes(accel);

export const hardwareFeatures = (accel: Accel) => ({
    hardware: accel !== 'none',
    vaapiDevice: accel === 'vaapi',
    qsvDevice: accel === 'qsv',
    tenBitDecoding: supports(['amf', 'qsv', 'nvenc', 'vaapi', 'videotoolbox', 'rkmpp'])(accel),
    hevcRext: supports(['qsv', 'nvenc', 'vaapi', 'videotoolbox'])(accel),
    enhancedNvdec: accel === 'nvenc',
    systemNativeDecoder: accel === 'qsv',
    intelLowPower: supports(['qsv', 'vaapi'])(accel),
    tonemapping: supports(['amf', 'qsv', 'nvenc', 'vaapi', 'videotoolbox', 'rkmpp'])(accel),
    vppTonemapping: supports(['qsv', 'vaapi'])(accel),
    videoToolboxTonemapping: accel === 'videotoolbox',
});

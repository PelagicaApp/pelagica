import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Radar } from 'lucide-react';
import { toast } from 'sonner';
import type { TunerHostInfo } from '@jellyfin/sdk/lib/generated-client/models';
import { useDiscoveredTuners, useSaveTunerHost, useTunerHostTypes } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { PolicySwitch } from '../user/PolicySwitch';
import { SelectField, SwitchGroup } from '../library/settings/shared';
import { FormField } from './shared';
import {
    BPS_PER_MBPS,
    FALLBACK_TUNER_TYPES,
    NEW_TUNER,
    parseCount,
    tunerName,
    useTunerTypeLabel,
} from './liveTvConfig';

/** Adds a tuner (`Id` unset) or edits an existing one. */
export const TunerDialog = ({
    tuner,
    onOpenChange,
}: {
    tuner: TunerHostInfo | null;
    onOpenChange: (open: boolean) => void;
}) => (
    <Dialog open={!!tuner} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            {tuner && (
                <TunerForm
                    key={tuner.Id ?? 'new'}
                    initial={tuner}
                    onDone={() => onOpenChange(false)}
                />
            )}
        </DialogContent>
    </Dialog>
);

const TunerForm = ({ initial, onDone }: { initial: TunerHostInfo; onDone: () => void }) => {
    const { t } = useTranslation('admin');
    const isNew = !initial.Id;
    const [draft, setDraft] = useState<TunerHostInfo>(initial);
    const [tunerCount, setTunerCount] = useState(String(initial.TunerCount ?? 0));
    const [bitrate, setBitrate] = useState(
        String((initial.FallbackMaxStreamingBitrate ?? 0) / BPS_PER_MBPS)
    );
    const { data: types } = useTunerHostTypes();
    const typeLabel = useTunerTypeLabel();
    const { data: discovered, isFetching: discovering } = useDiscoveredTuners(isNew);
    const { mutate, isPending } = useSaveTunerHost();

    const set = (patch: Partial<TunerHostInfo>) => setDraft((d) => ({ ...d, ...patch }));
    const isM3u = draft.Type === 'm3u';
    const isHdHomeRun = draft.Type === 'hdhomerun';
    const typeOptions = (types?.length ? types : FALLBACK_TUNER_TYPES)
        .filter((x) => x.Id)
        .map((x) => ({ value: x.Id!, label: typeLabel(x.Id) }));

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!draft.Url?.trim()) return;
        mutate(
            {
                ...draft,
                Url: draft.Url.trim(),
                FriendlyName: draft.FriendlyName?.trim() || null,
                UserAgent: draft.UserAgent?.trim() || null,
                TunerCount: parseCount(tunerCount, draft.TunerCount ?? 0),
                FallbackMaxStreamingBitrate: Math.round(
                    parseCount(bitrate, (draft.FallbackMaxStreamingBitrate ?? 0) / BPS_PER_MBPS) *
                        BPS_PER_MBPS
                ),
            },
            {
                onSuccess: () => {
                    toast.success(t('livetv_tuner_saved'));
                    onDone();
                },
                onError: () => toast.error(t('livetv_tuner_save_failed')),
            }
        );
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <DialogHeader>
                <DialogTitle>{t(isNew ? 'livetv_tuner_add' : 'livetv_tuner_edit')}</DialogTitle>
                <DialogDescription>{t('livetv_tuner_dialog_description')}</DialogDescription>
            </DialogHeader>

            {isNew && (discovering || (discovered?.length ?? 0) > 0) && (
                <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
                    <span className="text-sm font-medium flex items-center gap-2">
                        <Radar className="size-4 text-muted-foreground" />
                        {t('livetv_tuner_discovered')}
                        {discovering && <Spinner className="size-3.5" />}
                    </span>
                    <div className="flex flex-wrap gap-2">
                        {discovered?.map((found) => (
                            <Button
                                key={found.DeviceId ?? found.Url}
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setDraft({ ...NEW_TUNER, ...found, Id: undefined })}
                            >
                                {tunerName(found)}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            <SelectField
                label={t('livetv_tuner_type')}
                value={draft.Type ?? ''}
                options={typeOptions}
                onValueChange={(Type) => set({ Type })}
            />
            <FormField
                label={t(isM3u ? 'livetv_tuner_url_m3u' : 'livetv_tuner_url')}
                description={t(
                    isM3u ? 'livetv_tuner_url_m3u_description' : 'livetv_tuner_url_description'
                )}
                value={draft.Url ?? ''}
                onChange={(e) => set({ Url: e.target.value })}
                required
                autoFocus
            />
            <FormField
                label={t('livetv_tuner_name')}
                description={t('livetv_tuner_name_description')}
                value={draft.FriendlyName ?? ''}
                onChange={(e) => set({ FriendlyName: e.target.value })}
            />

            {isM3u && (
                <>
                    <FormField
                        label={t('livetv_tuner_user_agent')}
                        description={t('livetv_tuner_user_agent_description')}
                        value={draft.UserAgent ?? ''}
                        onChange={(e) => set({ UserAgent: e.target.value })}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                            label={t('livetv_tuner_count')}
                            description={t('livetv_tuner_count_description')}
                            inputMode="numeric"
                            value={tunerCount}
                            onChange={(e) => setTunerCount(e.target.value)}
                        />
                        <FormField
                            label={t('livetv_tuner_fallback_bitrate')}
                            description={t('livetv_tuner_fallback_bitrate_description')}
                            inputMode="decimal"
                            value={bitrate}
                            onChange={(e) => setBitrate(e.target.value)}
                        />
                    </div>
                </>
            )}

            <SwitchGroup>
                {isHdHomeRun && (
                    <>
                        <PolicySwitch
                            label={t('livetv_tuner_favorites_only')}
                            description={t('livetv_tuner_favorites_only_description')}
                            checked={!!draft.ImportFavoritesOnly}
                            onCheckedChange={(ImportFavoritesOnly) => set({ ImportFavoritesOnly })}
                        />
                        <PolicySwitch
                            label={t('livetv_tuner_hw_transcoding')}
                            description={t('livetv_tuner_hw_transcoding_description')}
                            checked={!!draft.AllowHWTranscoding}
                            onCheckedChange={(AllowHWTranscoding) => set({ AllowHWTranscoding })}
                        />
                    </>
                )}
                {isM3u && (
                    <>
                        <PolicySwitch
                            label={t('livetv_tuner_stream_sharing')}
                            description={t('livetv_tuner_stream_sharing_description')}
                            checked={!!draft.AllowStreamSharing}
                            onCheckedChange={(AllowStreamSharing) => set({ AllowStreamSharing })}
                        />
                        <PolicySwitch
                            label={t('livetv_tuner_stream_looping')}
                            description={t('livetv_tuner_stream_looping_description')}
                            checked={!!draft.EnableStreamLooping}
                            onCheckedChange={(EnableStreamLooping) => set({ EnableStreamLooping })}
                        />
                    </>
                )}
                <PolicySwitch
                    label={t('livetv_tuner_fmp4')}
                    description={t('livetv_tuner_fmp4_description')}
                    checked={!!draft.AllowFmp4TranscodingContainer}
                    onCheckedChange={(AllowFmp4TranscodingContainer) =>
                        set({ AllowFmp4TranscodingContainer })
                    }
                />
                <PolicySwitch
                    label={t('livetv_tuner_ignore_dts')}
                    description={t('livetv_tuner_ignore_dts_description')}
                    checked={!!draft.IgnoreDts}
                    onCheckedChange={(IgnoreDts) => set({ IgnoreDts })}
                />
                <PolicySwitch
                    label={t('livetv_tuner_native_framerate')}
                    description={t('livetv_tuner_native_framerate_description')}
                    checked={!!draft.ReadAtNativeFramerate}
                    onCheckedChange={(ReadAtNativeFramerate) => set({ ReadAtNativeFramerate })}
                />
            </SwitchGroup>

            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline" disabled={isPending}>
                        {t('cancel')}
                    </Button>
                </DialogClose>
                <Button type="submit" disabled={isPending || !draft.Url?.trim()}>
                    {isPending && <Spinner />}
                    {t(isNew ? 'livetv_tuner_add' : 'livetv_save')}
                </Button>
            </DialogFooter>
        </form>
    );
};

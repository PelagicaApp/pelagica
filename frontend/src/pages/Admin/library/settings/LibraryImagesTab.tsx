import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Settings2 } from 'lucide-react';
import type {
    ImageOption,
    ImageType,
    LibraryTypeOptionsDto,
} from '@jellyfin/sdk/lib/generated-client/models';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ProviderList } from './ProviderList';
import { getImageOption, MULTI_IMAGE_TYPES } from './providers';
import { MetadataNotice } from './LibraryMetadataTab';
import { useItemTypeLabel, useTypeOptions } from './useTypeOptions';
import { SettingsSection } from './shared';
import type { LibrarySettingsProps } from './features';

const numberValue = (value: string) => Math.max(0, Number.parseInt(value, 10) || 0);

// Mounted inside DialogContent, so the draft resets every time the dialog opens
const ImageOptionsForm = ({
    info,
    imageOptions,
    onSave,
}: {
    info: LibraryTypeOptionsDto;
    imageOptions: ImageOption[];
    onSave: (options: ImageOption[]) => void;
}) => {
    const { t } = useTranslation('admin');
    const types = info.SupportedImageTypes ?? [];
    const [draft, setDraft] = useState<ImageOption[]>(() =>
        types.map((type) => getImageOption(imageOptions, info.DefaultImageOptions, type))
    );

    const set = (type: ImageType, changes: Partial<ImageOption>) =>
        setDraft((current) => current.map((o) => (o.Type === type ? { ...o, ...changes } : o)));

    const toggles = draft.filter((o) => !MULTI_IMAGE_TYPES.includes(o.Type!));
    const multi = draft.filter((o) => MULTI_IMAGE_TYPES.includes(o.Type!));

    return (
        <>
            {toggles.length > 0 && (
                <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-medium">{t('library_image_types')}</h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                        {toggles.map((option) => {
                            const id = `image-option-${option.Type}`;
                            return (
                                <div key={option.Type} className="flex items-center gap-2">
                                    <Checkbox
                                        id={id}
                                        checked={(option.Limit ?? 0) > 0}
                                        onCheckedChange={(v) =>
                                            set(option.Type!, { Limit: v === true ? 1 : 0 })
                                        }
                                    />
                                    <Label htmlFor={id} className="text-sm font-normal">
                                        {t(`library_image_type_${option.Type}`, {
                                            defaultValue: option.Type,
                                        })}
                                    </Label>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
            {multi.map((option) => (
                <div key={option.Type} className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor={`limit-${option.Type}`}>
                            {t(`library_image_limit_${option.Type}`, {
                                defaultValue: option.Type,
                            })}
                        </Label>
                        <Input
                            id={`limit-${option.Type}`}
                            type="number"
                            min={0}
                            value={option.Limit ?? 0}
                            onChange={(e) =>
                                set(option.Type!, { Limit: numberValue(e.target.value) })
                            }
                        />
                    </div>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor={`width-${option.Type}`}>
                            {t('library_image_min_width')}
                        </Label>
                        <Input
                            id={`width-${option.Type}`}
                            type="number"
                            min={0}
                            step={100}
                            value={option.MinWidth ?? 0}
                            onChange={(e) =>
                                set(option.Type!, { MinWidth: numberValue(e.target.value) })
                            }
                        />
                    </div>
                </div>
            ))}
            <DialogFooter>
                <DialogClose asChild>
                    <Button variant="outline">{t('cancel')}</Button>
                </DialogClose>
                <Button onClick={() => onSave(draft)}>{t('save')}</Button>
            </DialogFooter>
        </>
    );
};

const ImageOptionsButton = ({
    title,
    info,
    imageOptions,
    onSave,
}: {
    title: string;
    info: LibraryTypeOptionsDto;
    imageOptions: ImageOption[];
    onSave: (options: ImageOption[]) => void;
}) => {
    const { t } = useTranslation('admin');
    const [open, setOpen] = useState(false);
    if (!info.SupportedImageTypes?.length) return null;

    return (
        <>
            <Button
                variant="ghost"
                size="sm"
                className="rounded-full text-muted-foreground"
                onClick={() => setOpen(true)}
            >
                <Settings2 />
                {t('library_image_settings')}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {t('library_image_settings_title', { type: title })}
                        </DialogTitle>
                        <DialogDescription>
                            {t('library_image_settings_description')}
                        </DialogDescription>
                    </DialogHeader>
                    <ImageOptionsForm
                        info={info}
                        imageOptions={imageOptions}
                        onSave={(options) => {
                            onSave(options);
                            setOpen(false);
                        }}
                    />
                </DialogContent>
            </Dialog>
        </>
    );
};

export const LibraryImagesTab = (props: LibrarySettingsProps) => {
    const { t } = useTranslation('admin');
    const typeLabel = useItemTypeLabel();
    const { resolved, patch } = useTypeOptions(props);
    const withFetchers = resolved.filter((r) => r.imageFetchers.length > 0);

    return (
        <div className="flex flex-col gap-4">
            <MetadataNotice />
            <SettingsSection
                title={t('library_section_image_fetchers')}
                description={t('library_image_fetchers_description')}
            >
                {withFetchers.length === 0 && (
                    <p className="text-sm text-muted-foreground">{t('library_no_providers')}</p>
                )}
                {withFetchers.map((entry) => (
                    <ProviderList
                        key={entry.type}
                        title={typeLabel(entry.type)}
                        providers={entry.imageFetchers}
                        onChange={(imageFetchers) => patch(entry.type, { imageFetchers })}
                        action={
                            <ImageOptionsButton
                                title={typeLabel(entry.type)}
                                info={entry.info}
                                imageOptions={entry.imageOptions}
                                onSave={(imageOptions) => patch(entry.type, { imageOptions })}
                            />
                        }
                    />
                ))}
            </SettingsSection>
        </div>
    );
};

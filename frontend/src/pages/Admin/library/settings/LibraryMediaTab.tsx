import { useTranslation } from 'react-i18next';
import { PolicySwitch } from '../../user/PolicySwitch';
import { ProviderList } from './ProviderList';
import { resolveDisabledList, toDisabledList } from './providers';
import { SettingsSection, SwitchGroup } from './shared';
import type { LibrarySettingsProps } from './features';

export const LibraryMediaTab = ({ options, info, update }: LibrarySettingsProps) => {
    const { t } = useTranslation('admin');
    const segmentProviders = resolveDisabledList(
        info?.MediaSegmentProviders,
        options.MediaSegmentProviderOrder,
        options.DisabledMediaSegmentProviders
    );

    return (
        <div className="flex flex-col gap-4">
            <SettingsSection title={t('library_section_trickplay')}>
                <SwitchGroup>
                    <PolicySwitch
                        label={t('library_opt_trickplay')}
                        description={t('library_opt_trickplay_description')}
                        checked={!!options.EnableTrickplayImageExtraction}
                        onCheckedChange={(EnableTrickplayImageExtraction) =>
                            update({ EnableTrickplayImageExtraction })
                        }
                    />
                    <PolicySwitch
                        label={t('library_opt_trickplay_during_scan')}
                        description={t('library_opt_trickplay_during_scan_description')}
                        checked={!!options.ExtractTrickplayImagesDuringLibraryScan}
                        disabled={!options.EnableTrickplayImageExtraction}
                        onCheckedChange={(ExtractTrickplayImagesDuringLibraryScan) =>
                            update({ ExtractTrickplayImagesDuringLibraryScan })
                        }
                    />
                    <PolicySwitch
                        label={t('library_opt_trickplay_with_media')}
                        description={t('library_opt_trickplay_with_media_description')}
                        checked={!!options.SaveTrickplayWithMedia}
                        disabled={!options.EnableTrickplayImageExtraction}
                        onCheckedChange={(SaveTrickplayWithMedia) =>
                            update({ SaveTrickplayWithMedia })
                        }
                    />
                </SwitchGroup>
            </SettingsSection>

            <SettingsSection title={t('library_section_chapter_images')}>
                <SwitchGroup>
                    <PolicySwitch
                        label={t('library_opt_chapter_images')}
                        description={t('library_opt_chapter_images_description')}
                        checked={!!options.EnableChapterImageExtraction}
                        onCheckedChange={(EnableChapterImageExtraction) =>
                            update({ EnableChapterImageExtraction })
                        }
                    />
                    <PolicySwitch
                        label={t('library_opt_chapter_images_during_scan')}
                        description={t('library_opt_chapter_images_during_scan_description')}
                        checked={!!options.ExtractChapterImagesDuringLibraryScan}
                        disabled={!options.EnableChapterImageExtraction}
                        onCheckedChange={(ExtractChapterImagesDuringLibraryScan) =>
                            update({ ExtractChapterImagesDuringLibraryScan })
                        }
                    />
                </SwitchGroup>
            </SettingsSection>

            {segmentProviders.length > 0 && (
                <SettingsSection title={t('library_section_media_segments')}>
                    <ProviderList
                        title={t('library_media_segment_providers')}
                        description={t('library_media_segment_providers_description')}
                        providers={segmentProviders}
                        onChange={(next) => {
                            const { order, disabled } = toDisabledList(next);
                            update({
                                MediaSegmentProviderOrder: order,
                                DisabledMediaSegmentProviders: disabled,
                            });
                        }}
                    />
                </SettingsSection>
            )}
        </div>
    );
};

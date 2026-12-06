import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useCultures } from '@pelagica/core';
import { Label } from '@/components/ui/label';
import { MultiSelect } from '@/components/ui/multi-select';
import { PolicySwitch } from '../../user/PolicySwitch';
import { ProviderList } from './ProviderList';
import { resolveDisabledList, toDisabledList } from './providers';
import { SettingsSection, SwitchGroup } from './shared';
import type { LibrarySettingsProps } from './features';

export const LibrarySubtitlesTab = ({ options, info, update }: LibrarySettingsProps) => {
    const { t, i18n } = useTranslation('admin');
    const { data: cultures } = useCultures();

    const languages = useMemo(
        () =>
            (cultures ?? [])
                .filter((c) => c.ThreeLetterISOLanguageName)
                .sort((a, b) =>
                    (a.DisplayName ?? '').localeCompare(b.DisplayName ?? '', i18n.language)
                )
                .map((c) => ({
                    value: c.ThreeLetterISOLanguageName!,
                    label: c.DisplayName ?? c.ThreeLetterISOLanguageName!,
                })),
        [cultures, i18n.language]
    );

    const fetchers = resolveDisabledList(
        info?.SubtitleFetchers,
        options.SubtitleFetcherOrder,
        options.DisabledSubtitleFetchers
    );

    return (
        <div className="flex flex-col gap-4">
            <SettingsSection
                title={t('library_section_subtitle_downloads')}
                description={t('library_subtitle_downloads_description')}
            >
                <div className="flex flex-col gap-2">
                    <Label>{t('library_subtitle_languages')}</Label>
                    <MultiSelect
                        options={languages}
                        selected={options.SubtitleDownloadLanguages ?? []}
                        onChange={(SubtitleDownloadLanguages) =>
                            update({ SubtitleDownloadLanguages })
                        }
                        placeholder={t('library_subtitle_languages_placeholder')}
                    />
                </div>
                {fetchers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        {t('library_no_subtitle_providers')}
                    </p>
                ) : (
                    <ProviderList
                        title={t('library_subtitle_fetchers')}
                        description={t('library_subtitle_fetchers_description')}
                        providers={fetchers}
                        onChange={(next) => {
                            const { order, disabled } = toDisabledList(next);
                            update({
                                SubtitleFetcherOrder: order,
                                DisabledSubtitleFetchers: disabled,
                            });
                        }}
                    />
                )}
                <SwitchGroup>
                    <PolicySwitch
                        label={t('library_opt_perfect_subtitle_match')}
                        description={t('library_opt_perfect_subtitle_match_description')}
                        checked={!!options.RequirePerfectSubtitleMatch}
                        onCheckedChange={(RequirePerfectSubtitleMatch) =>
                            update({ RequirePerfectSubtitleMatch })
                        }
                    />
                    <PolicySwitch
                        label={t('library_opt_skip_if_embedded_subtitles')}
                        description={t('library_opt_skip_if_embedded_subtitles_description')}
                        checked={!!options.SkipSubtitlesIfEmbeddedSubtitlesPresent}
                        onCheckedChange={(SkipSubtitlesIfEmbeddedSubtitlesPresent) =>
                            update({ SkipSubtitlesIfEmbeddedSubtitlesPresent })
                        }
                    />
                    <PolicySwitch
                        label={t('library_opt_skip_if_audio_matches')}
                        description={t('library_opt_skip_if_audio_matches_description')}
                        checked={!!options.SkipSubtitlesIfAudioTrackMatches}
                        onCheckedChange={(SkipSubtitlesIfAudioTrackMatches) =>
                            update({ SkipSubtitlesIfAudioTrackMatches })
                        }
                    />
                    <PolicySwitch
                        label={t('library_opt_save_subtitles_with_media')}
                        description={t('library_opt_save_subtitles_with_media_description')}
                        checked={options.SaveSubtitlesWithMedia !== false}
                        onCheckedChange={(SaveSubtitlesWithMedia) =>
                            update({ SaveSubtitlesWithMedia })
                        }
                    />
                </SwitchGroup>
            </SettingsSection>
        </div>
    );
};

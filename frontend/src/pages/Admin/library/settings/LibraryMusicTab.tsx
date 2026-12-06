import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { MultiSelect } from '@/components/ui/multi-select';
import { PolicySwitch } from '../../user/PolicySwitch';
import { ProviderList } from './ProviderList';
import { resolveDisabledList, toDisabledList } from './providers';
import { SettingsSection, SwitchGroup } from './shared';
import type { LibrarySettingsProps } from './features';

const DEFAULT_DELIMITERS = ['/', '|', ';', '\\'];

export const LibraryMusicTab = ({ options, info, update }: LibrarySettingsProps) => {
    const { t } = useTranslation('admin');
    const lyricFetchers = resolveDisabledList(
        info?.LyricFetchers,
        options.LyricFetcherOrder,
        options.DisabledLyricFetchers
    );
    const delimiters = options.CustomTagDelimiters ?? [];
    const whitelist = options.DelimiterWhitelist ?? [];

    return (
        <div className="flex flex-col gap-4">
            <SettingsSection title={t('library_section_music')}>
                <SwitchGroup>
                    <PolicySwitch
                        label={t('library_opt_lufs_scan')}
                        description={t('library_opt_lufs_scan_description')}
                        checked={!!options.EnableLUFSScan}
                        onCheckedChange={(EnableLUFSScan) => update({ EnableLUFSScan })}
                    />
                    <PolicySwitch
                        label={t('library_opt_nonstandard_artists_tag')}
                        description={t('library_opt_nonstandard_artists_tag_description')}
                        checked={!!options.PreferNonstandardArtistsTag}
                        onCheckedChange={(PreferNonstandardArtistsTag) =>
                            update({ PreferNonstandardArtistsTag })
                        }
                    />
                    <PolicySwitch
                        label={t('library_opt_custom_delimiters')}
                        description={t('library_opt_custom_delimiters_description')}
                        checked={!!options.UseCustomTagDelimiters}
                        onCheckedChange={(UseCustomTagDelimiters) =>
                            update({ UseCustomTagDelimiters })
                        }
                    />
                </SwitchGroup>
                {options.UseCustomTagDelimiters && (
                    <>
                        <div className="flex flex-col gap-2">
                            <Label>{t('library_tag_delimiters')}</Label>
                            <MultiSelect
                                options={[...new Set([...DEFAULT_DELIMITERS, ...delimiters])].map(
                                    (d) => ({ value: d, label: d })
                                )}
                                selected={delimiters}
                                onChange={(CustomTagDelimiters) => update({ CustomTagDelimiters })}
                                placeholder={t('library_tag_delimiters_placeholder')}
                                allowCustom
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label>{t('library_delimiter_whitelist')}</Label>
                            <MultiSelect
                                options={whitelist.map((w) => ({ value: w, label: w }))}
                                selected={whitelist}
                                onChange={(DelimiterWhitelist) => update({ DelimiterWhitelist })}
                                placeholder={t('library_delimiter_whitelist_placeholder')}
                                allowCustom
                            />
                            <p className="text-xs text-muted-foreground">
                                {t('library_delimiter_whitelist_description')}
                            </p>
                        </div>
                    </>
                )}
            </SettingsSection>

            <SettingsSection title={t('library_section_lyrics')}>
                {lyricFetchers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('library_no_providers')}</p>
                ) : (
                    <ProviderList
                        title={t('library_lyric_fetchers')}
                        description={t('library_lyric_fetchers_description')}
                        providers={lyricFetchers}
                        onChange={(next) => {
                            const { order, disabled } = toDisabledList(next);
                            update({ LyricFetcherOrder: order, DisabledLyricFetchers: disabled });
                        }}
                    />
                )}
                <SwitchGroup>
                    <PolicySwitch
                        label={t('library_opt_save_lyrics_with_media')}
                        description={t('library_opt_save_lyrics_with_media_description')}
                        checked={!!options.SaveLyricsWithMedia}
                        onCheckedChange={(SaveLyricsWithMedia) => update({ SaveLyricsWithMedia })}
                    />
                </SwitchGroup>
            </SettingsSection>
        </div>
    );
};

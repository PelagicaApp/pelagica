import { useTranslation } from 'react-i18next';
import type { AppConfig, PlayerControlsLogoSize } from '@pelagica/core';
import { PLAYER_CONTROLS_LOGO_SIZES, useStatsConsent } from '@pelagica/core';
import { useSetStatsConsent } from '@pelagica/core';
import { StringInput, BooleanInput, RadioInput } from '../components/SettingsInputs';
import { isDesktopApp } from '../../../utils/desktopApp';
import { SettingsSection, SwitchGroup } from '../../Admin/library/settings/shared';

const StatsConsentSetting = () => {
    const { t } = useTranslation('settings');
    const { data: statsConsent } = useStatsConsent();
    const setStatsConsent = useSetStatsConsent();

    return (
        <BooleanInput
            label={t('usage_statistics_label')}
            checked={statsConsent === 'granted'}
            onChange={(checked) => setStatsConsent.mutate(checked)}
        />
    );
};

export const GeneralTab = ({
    config,
    saveConfig,
}: {
    config: AppConfig;
    saveConfig: (updater: (prev: AppConfig) => AppConfig) => void;
}) => {
    const { t } = useTranslation('settings');

    const isDesktop = isDesktopApp();

    const set = <K extends keyof AppConfig>(key: K, value: AppConfig[K]) =>
        saveConfig((prev) => ({ ...prev, [key]: value }));

    return (
        <div className="flex flex-col gap-4">
            <SettingsSection title={t('seerr_integration')} description={t('seerr_description')}>
                <StringInput
                    label={t('seerr_url_label')}
                    value={config.seerrUrl || ''}
                    onChange={(value) => set('seerrUrl', value)}
                    placeholder={t('seerr_url_placeholder')}
                />
            </SettingsSection>

            <SettingsSection title="Streamystats" description={t('streamystats_description')}>
                <StringInput
                    label={t('streamystats_url_label')}
                    value={config.streamystatsUrl || ''}
                    onChange={(value) => set('streamystatsUrl', value)}
                    placeholder={t('streamystats_url_placeholder')}
                />
                <SwitchGroup>
                    <BooleanInput
                        label={t('show_streamystats_button_label')}
                        checked={config.showStreamystatsButton || false}
                        onChange={(checked) => set('showStreamystatsButton', checked)}
                    />
                </SwitchGroup>
            </SettingsSection>

            <SettingsSection
                title={t('watched_state_badges')}
                description={t('watched_state_badges_description')}
            >
                <SwitchGroup>
                    <BooleanInput
                        label={t('watched_state_badge_homescreen_label')}
                        checked={config.watchedStateBadgeHomeScreen || false}
                        onChange={(checked) => set('watchedStateBadgeHomeScreen', checked)}
                    />
                    <BooleanInput
                        label={t('watched_state_badge_library_label')}
                        checked={config.watchedStateBadgeLibrary || false}
                        onChange={(checked) => set('watchedStateBadgeLibrary', checked)}
                    />
                    <BooleanInput
                        label={t('watched_state_badge_genre_label')}
                        checked={config.watchedStateBadgeGenre || false}
                        onChange={(checked) => set('watchedStateBadgeGenre', checked)}
                    />
                    <BooleanInput
                        label={t('watched_state_badge_search_label')}
                        checked={config.watchedStateBadgeSearch || false}
                        onChange={(checked) => set('watchedStateBadgeSearch', checked)}
                    />
                </SwitchGroup>
            </SettingsSection>

            <SettingsSection
                title={t('show_logo_in_player_controls')}
                description={t('show_logo_in_player_controls_description')}
            >
                <SwitchGroup>
                    <BooleanInput
                        label={t('show_logo_in_player_controls_label')}
                        checked={config.showLogoInPlayerControls || false}
                        onChange={(checked) => set('showLogoInPlayerControls', checked)}
                    />
                </SwitchGroup>
                {config.showLogoInPlayerControls && (
                    <RadioInput
                        label={t('player_controls_logo_size_label')}
                        value={config.playerControlsLogoSize || ''}
                        onChange={(value) =>
                            set('playerControlsLogoSize', value as PlayerControlsLogoSize)
                        }
                        options={PLAYER_CONTROLS_LOGO_SIZES.map((size) => ({
                            value: size,
                            label: t(`player_controls_logo_size_${size}`),
                        }))}
                    />
                )}
            </SettingsSection>

            <SettingsSection title={t('login_page')} description={t('login_page_description')}>
                <SwitchGroup>
                    <BooleanInput
                        label={t('hide_back_to_server_button_label')}
                        checked={config.hideBackToServerButton || false}
                        onChange={(checked) => set('hideBackToServerButton', checked)}
                    />
                </SwitchGroup>
            </SettingsSection>

            {!isDesktop && (
                <SettingsSection
                    title={t('usage_statistics')}
                    description={t('usage_statistics_description')}
                >
                    <SwitchGroup>
                        <StatsConsentSetting />
                    </SwitchGroup>
                </SettingsSection>
            )}
        </div>
    );
};

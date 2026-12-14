import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import type { AppConfig } from '@pelagica/core';
import { getServerUrl } from '@pelagica/core';
import { getPluginLogoUrl, uploadPluginLogo } from '@pelagica/core';
import FileDropInput from '@/components/FileDropInput';
import { StringInput, BooleanInput } from '../components/SettingsInputs';
import { SettingsSection, SwitchGroup } from '../../Admin/library/settings/shared';

type LogoMode = 'light' | 'dark';
type SaveConfig = (updater: (prev: AppConfig) => AppConfig) => void;

const logoKey = (mode: LogoMode) => (mode === 'light' ? 'logoLightUrl' : 'logoDarkUrl');

const LogoSection = ({
    mode,
    config,
    saveConfig,
}: {
    mode: LogoMode;
    config: AppConfig;
    saveConfig: SaveConfig;
}) => {
    const { t } = useTranslation('settings');
    const [file, setFile] = useState<File | null>(null);
    const key = logoKey(mode);

    const upload = async (selected: File) => {
        const serverUrl = getServerUrl();
        if (!serverUrl) throw new Error('Server URL not set');
        await uploadPluginLogo(serverUrl, mode, selected);
        const uploadedUrl = `${getPluginLogoUrl(serverUrl, mode)}?v=${Date.now()}`;
        saveConfig((prev) => ({ ...prev, [key]: uploadedUrl }));
    };

    return (
        <SettingsSection title={t(`branding_section_logo_${mode}`)}>
            <StringInput
                label={t(`logo_${mode}_url_label`)}
                value={config[key] || ''}
                onChange={(value) => saveConfig((prev) => ({ ...prev, [key]: value }))}
                placeholder={t('logo_url_placeholder')}
                description={t(`logo_${mode}_url_description`)}
            />
            <div className="flex flex-col gap-2">
                <Label>{t(`upload_${mode}_logo_label`)}</Label>
                <FileDropInput
                    accept="image/*"
                    value={file}
                    onChange={(selected) => {
                        setFile(selected);
                        if (!selected) return;
                        void (async () => {
                            try {
                                await upload(selected);
                                toast.success(t('logo_upload_success'));
                            } catch (uploadError) {
                                console.error(`Error uploading ${mode} logo:`, uploadError);
                                toast.error(t('logo_upload_error'));
                            } finally {
                                setFile(null);
                            }
                        })();
                    }}
                />
            </div>
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => {
                    saveConfig((prev) => ({ ...prev, [key]: '' }));
                    setFile(null);
                    toast.success(t('logo_reset_success'));
                }}
            >
                <RotateCcw />
                {t(`reset_${mode}_logo_label`)}
            </Button>
        </SettingsSection>
    );
};

export const BrandingTab = ({
    config,
    saveConfig,
}: {
    config: AppConfig;
    saveConfig: SaveConfig;
}) => {
    const { t } = useTranslation('settings');

    return (
        <div className="flex flex-col gap-4">
            <SettingsSection title={t('branding_section_general')}>
                <StringInput
                    label={t('server_name_label')}
                    value={config.serverName || ''}
                    onChange={(value) => saveConfig((prev) => ({ ...prev, serverName: value }))}
                    placeholder={t('server_name_placeholder')}
                    description={t('server_name_description')}
                />
                <SwitchGroup>
                    <BooleanInput
                        label={t('show_logo_in_top_bar_label')}
                        checked={config.showLogoInTopBar !== false}
                        onChange={(checked) =>
                            saveConfig((prev) => ({ ...prev, showLogoInTopBar: checked }))
                        }
                    />
                </SwitchGroup>
            </SettingsSection>
            <LogoSection mode="light" config={config} saveConfig={saveConfig} />
            <LogoSection mode="dark" config={config} saveConfig={saveConfig} />
        </div>
    );
};

import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAutoSaveConfig } from './useAutoSaveConfig';
import { SettingsSkeleton } from './components/SettingsSkeleton';
import { PluginRequiredNotice } from './components/PluginRequiredNotice';
import { usePelagicaPluginStatus } from '@/hooks/api/usePelagicaPluginStatus';
import { GeneralTab } from './tabs/GeneralTab';
import { HomeSectionsTab } from './tabs/HomeSectionsTab';
import { ItemPageTab } from './tabs/ItemPageTab';
import { BrandingTab } from './tabs/BrandingTab';
import { ThemesTab } from './tabs/ThemesTab';
import { LinksTab } from './tabs/LinksTab';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getServerUrl } from '@pelagica/core';

const TABS = ['general', 'homesections', 'itempage', 'branding', 'themes', 'links'] as const;

const SettingsPage = () => {
    const { t } = useTranslation('settings');
    const { t: tAdmin } = useTranslation('admin');
    const { config, loading, error, saveConfig } = useAutoSaveConfig();
    const pluginStatus = usePelagicaPluginStatus();
    const [searchParams, setSearchParams] = useSearchParams();
    const requested = searchParams.get('tab');
    const activeTab = TABS.find((tab) => tab === requested) ?? 'general';
    const queryClient = useQueryClient();

    useEffect(() => {
        queryClient.invalidateQueries({ queryKey: ['config', getServerUrl()] });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const content = () => {
        if (loading || pluginStatus.status === 'checking') return <SettingsSkeleton />;
        if (error || !config) {
            return <p className="text-sm text-muted-foreground">{t('load_error')}</p>;
        }
        if (pluginStatus.status !== 'active') {
            return (
                <PluginRequiredNotice
                    status={pluginStatus.status}
                    installing={pluginStatus.installing}
                    restarting={pluginStatus.restarting}
                    onInstall={pluginStatus.install}
                    onRestart={pluginStatus.restart}
                />
            );
        }
        return (
            <Tabs
                value={activeTab}
                onValueChange={(value) =>
                    setSearchParams(value === 'general' ? {} : { tab: value }, { replace: true })
                }
                className="flex flex-col gap-4"
            >
                <TabsList className="flex-wrap h-auto">
                    {TABS.map((tab) => (
                        <TabsTrigger key={tab} value={tab}>
                            {t(`category_${tab}`)}
                        </TabsTrigger>
                    ))}
                </TabsList>
                <TabsContent value="general">
                    <GeneralTab config={config} saveConfig={saveConfig} />
                </TabsContent>
                <TabsContent value="homesections">
                    <HomeSectionsTab config={config} saveConfig={saveConfig} />
                </TabsContent>
                <TabsContent value="itempage">
                    <ItemPageTab config={config} saveConfig={saveConfig} />
                </TabsContent>
                <TabsContent value="branding">
                    <BrandingTab config={config} saveConfig={saveConfig} />
                </TabsContent>
                <TabsContent value="themes">
                    <ThemesTab config={config} saveConfig={saveConfig} />
                </TabsContent>
                <TabsContent value="links">
                    <LinksTab config={config} saveConfig={saveConfig} />
                </TabsContent>
            </Tabs>
        );
    };

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-2xl font-semibold">{tAdmin('pelagica_settings')}</h1>
            {content()}
        </div>
    );
};

export default SettingsPage;

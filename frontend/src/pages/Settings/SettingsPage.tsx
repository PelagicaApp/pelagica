import { useEffect, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { getServerUrl, type AppConfig } from '@pelagica/core';
import { usePelagicaPluginStatus } from '@/hooks/api/usePelagicaPluginStatus';
import { useAutoSaveConfig } from './useAutoSaveConfig';
import { SettingsSkeleton } from './components/SettingsSkeleton';
import { PluginRequiredNotice } from './components/PluginRequiredNotice';
import { GeneralTab } from './tabs/GeneralTab';
import { HomeSectionsTab } from './tabs/HomeSectionsTab';
import { ItemPageTab } from './tabs/ItemPageTab';
import { BrandingTab } from './tabs/BrandingTab';
import { ThemesTab } from './tabs/ThemesTab';
import { LinksTab } from './tabs/LinksTab';
import {
    isPelagicaSettingsSection,
    pelagicaSettingsLabelKey,
    pelagicaSettingsPath,
    type PelagicaSettingsSection,
} from './sections';

type SectionProps = {
    config: AppConfig;
    saveConfig: (updater: (prev: AppConfig) => AppConfig) => void;
};

const SECTION_COMPONENTS: Record<PelagicaSettingsSection, ComponentType<SectionProps>> = {
    general: GeneralTab,
    homesections: HomeSectionsTab,
    itempage: ItemPageTab,
    branding: BrandingTab,
    themes: ThemesTab,
    links: LinksTab,
};

/** One page of Pelagica's server-wide settings, picked by the `:section` route parameter. */
const SettingsPage = () => {
    const { t } = useTranslation('settings');
    const { section: sectionParam } = useParams();
    const [searchParams] = useSearchParams();
    const { config, loading, error, saveConfig } = useAutoSaveConfig();
    const pluginStatus = usePelagicaPluginStatus();
    const queryClient = useQueryClient();

    useEffect(() => {
        queryClient.invalidateQueries({ queryKey: ['config', getServerUrl()] });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Links from before the sections moved into the sidebar used ?tab=<section>.
    const legacyTab = searchParams.get('tab');
    if (!sectionParam && isPelagicaSettingsSection(legacyTab)) {
        return <Navigate to={pelagicaSettingsPath(legacyTab)} replace />;
    }
    // General lives at the base path; unknown sections fall back to it too.
    if (sectionParam !== undefined && !isPelagicaSettingsSection(sectionParam)) {
        return <Navigate to={pelagicaSettingsPath('general')} replace />;
    }
    if (sectionParam === 'general') {
        return <Navigate to={pelagicaSettingsPath('general')} replace />;
    }
    const section: PelagicaSettingsSection = sectionParam ?? 'general';
    const Section = SECTION_COMPONENTS[section];

    const content = () => {
        if (loading || pluginStatus.status === 'checking') return <SettingsSkeleton />;
        if (error || !config) {
            return <p className="text-sm text-muted-foreground">{t('load_error')}</p>;
        }
        if (pluginStatus.status !== 'active') {
            return (
                <div className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm">
                    <PluginRequiredNotice
                        status={pluginStatus.status}
                        installing={pluginStatus.installing}
                        restarting={pluginStatus.restarting}
                        onInstall={pluginStatus.install}
                        onRestart={pluginStatus.restart}
                    />
                </div>
            );
        }
        return <Section config={config} saveConfig={saveConfig} />;
    };

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-2xl font-semibold">{t(pelagicaSettingsLabelKey(section))}</h1>
            {content()}
        </div>
    );
};

export default SettingsPage;

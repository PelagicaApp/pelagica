import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
    type ConfigPatch,
    useServerConfiguration,
    useUpdateServerConfiguration,
} from '@pelagica/core';
import type { ServerConfiguration } from '@jellyfin/sdk/lib/generated-client/models';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ServerSettingsState } from './library/server/ServerSettingsState';
import { TranscodingTab } from './playback/TranscodingTab';
import { ResumeTab, StreamingTab, TrickplayTab } from './playback/ServerPlaybackTabs';

const TABS = ['transcoding', 'resume', 'streaming', 'trickplay'] as const;

const AdminPlaybackPage = () => {
    const { t } = useTranslation('admin');
    const [searchParams, setSearchParams] = useSearchParams();
    const { data: config, isLoading, isError } = useServerConfiguration();
    const updateConfig = useUpdateServerConfiguration();

    const requested = searchParams.get('tab');
    const tab = TABS.find((x) => x === requested) ?? 'transcoding';
    const update = (patch: ConfigPatch<ServerConfiguration>) =>
        updateConfig.mutate(patch, {
            onError: () => toast.error(t('server_settings_save_failed')),
        });

    const serverTab = (Content: typeof ResumeTab) => (
        <ServerSettingsState isLoading={isLoading} isError={isError}>
            {config && <Content config={config} update={update} />}
        </ServerSettingsState>
    );

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-2xl font-semibold">{t('playback')}</h1>
            <Tabs
                value={tab}
                onValueChange={(value) =>
                    setSearchParams(value === 'transcoding' ? {} : { tab: value }, {
                        replace: true,
                    })
                }
                className="flex flex-col gap-4"
            >
                <TabsList className="flex-wrap h-auto">
                    {TABS.map((value) => (
                        <TabsTrigger key={value} value={value}>
                            {t(`playback_tab_${value}`)}
                        </TabsTrigger>
                    ))}
                </TabsList>
                <TabsContent value="transcoding">
                    <TranscodingTab />
                </TabsContent>
                <TabsContent value="resume">{serverTab(ResumeTab)}</TabsContent>
                <TabsContent value="streaming">{serverTab(StreamingTab)}</TabsContent>
                <TabsContent value="trickplay">{serverTab(TrickplayTab)}</TabsContent>
            </Tabs>
        </div>
    );
};

export default AdminPlaybackPage;

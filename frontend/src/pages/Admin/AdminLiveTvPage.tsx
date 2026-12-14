import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import {
    type ConfigPatch,
    useNamedConfiguration,
    useRefreshGuide,
    useUpdateNamedConfiguration,
} from '@pelagica/core';
import type { LiveTvOptions } from '@jellyfin/sdk/lib/generated-client/models';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ServerSettingsState } from './library/server/ServerSettingsState';
import { GuideProvidersTab, RecordingsTab, TunersTab } from './livetv/LiveTvTabs';

const TABS = ['tuners', 'guide', 'recordings'] as const;

const AdminLiveTvPage = () => {
    const { t } = useTranslation('admin');
    const [searchParams, setSearchParams] = useSearchParams();
    const { data: config, isLoading, isError } = useNamedConfiguration('livetv');
    const updateConfig = useUpdateNamedConfiguration('livetv');
    const refreshGuide = useRefreshGuide();

    const requested = searchParams.get('tab');
    const tab = TABS.find((x) => x === requested) ?? 'tuners';
    const update = (patch: ConfigPatch<LiveTvOptions>) =>
        updateConfig.mutate(patch, {
            onError: () => toast.error(t('server_settings_save_failed')),
        });

    const withConfig = (render: (config: LiveTvOptions) => ReactNode) => (
        <ServerSettingsState isLoading={isLoading} isError={isError}>
            {config && render(config)}
        </ServerSettingsState>
    );

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-2xl font-semibold">{t('livetv')}</h1>
                <Button
                    variant="outline"
                    size="sm"
                    disabled={refreshGuide.isPending}
                    onClick={() =>
                        refreshGuide.mutate(undefined, {
                            onSuccess: () => toast.success(t('livetv_refresh_guide_started')),
                            onError: () => toast.error(t('livetv_refresh_guide_failed')),
                        })
                    }
                >
                    {refreshGuide.isPending ? <Spinner /> : <RefreshCw />}
                    {t('livetv_refresh_guide')}
                </Button>
            </div>
            <Tabs
                value={tab}
                onValueChange={(value) =>
                    setSearchParams(value === 'tuners' ? {} : { tab: value }, { replace: true })
                }
                className="flex flex-col gap-4"
            >
                <TabsList className="flex-wrap h-auto">
                    {TABS.map((value) => (
                        <TabsTrigger key={value} value={value}>
                            {t(`livetv_tab_${value}`)}
                        </TabsTrigger>
                    ))}
                </TabsList>
                <TabsContent value="tuners">
                    {withConfig((c) => (
                        <TunersTab config={c} />
                    ))}
                </TabsContent>
                <TabsContent value="guide">
                    {withConfig((c) => (
                        <GuideProvidersTab config={c} />
                    ))}
                </TabsContent>
                <TabsContent value="recordings">
                    {withConfig((c) => (
                        <RecordingsTab config={c} update={update} />
                    ))}
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default AdminLiveTvPage;

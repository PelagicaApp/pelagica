import Page from '../Page';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { useLocalStorage } from 'usehooks-ts';
import { CalendarClock, LayoutList, ListTree, Radio } from 'lucide-react';
import { useCurrentUser, useLiveTvRecordings } from '@pelagica/core';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LiveTvGuide from './LiveTvGuide';
import LiveTvChannels from './LiveTvChannels';
import LiveTvOnNow from './LiveTvOnNow';
import LiveTvRecordings from './LiveTvRecordings';
import LiveTvChannelSearchBar from './LiveTvChannelSearchBar';
import LiveTvFilterChips from './LiveTvFilterChips';
import { ProgramDetailsProvider } from './ProgramDetailsSheet';
import { useLiveTvChannelList } from './useLiveTvChannelList';
import {
    CATEGORY_FILTER_OPTIONS,
    isChannelCategoryFilter,
    type ChannelCategoryFilter,
} from './liveTvChannelFilters';
import type { ChannelSortMode } from './liveTvUtils';

type LiveTvTab = 'onNow' | 'guide' | 'channels' | 'recordings';
const TABS: LiveTvTab[] = ['onNow', 'guide', 'channels', 'recordings'];

const LivetvPage = () => {
    const { t } = useTranslation(['live', 'common']);
    const [storedTab, setTab] = useLocalStorage<LiveTvTab>('liveTvTab', 'onNow');
    const [storedFilter, setCategoryFilter] = useLocalStorage<ChannelCategoryFilter>(
        'liveTvCategoryFilter',
        'all'
    );
    const [storedSort, setSortMode] = useLocalStorage<ChannelSortMode>('liveTvSortMode', 'number');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Guard against stale or hand-edited localStorage values
    const categoryFilter = isChannelCategoryFilter(storedFilter) ? storedFilter : 'all';
    const sortMode: ChannelSortMode = storedSort === 'name' ? 'name' : 'number';

    const { data: user } = useCurrentUser();
    const canManageRecordings = Boolean(
        user?.Policy?.EnableLiveTvManagement || user?.Policy?.IsAdministrator
    );
    const { data: recordings } = useLiveTvRecordings();
    const showRecordings = canManageRecordings || (recordings?.length ?? 0) > 0;
    const tab =
        TABS.includes(storedTab) && (storedTab !== 'recordings' || showRecordings)
            ? storedTab
            : 'onNow';

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchTerm), 250);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const channelList = useLiveTvChannelList({
        filters: CATEGORY_FILTER_OPTIONS[categoryFilter],
        searchTerm: debouncedSearch,
        sortMode,
    });

    const showChannelControls = tab === 'guide' || tab === 'channels';

    return (
        <Page title={t('live:title')} requiresAuth className="flex-1">
            <ProgramDetailsProvider>
                <Tabs value={tab} onValueChange={(value) => setTab(value as LiveTvTab)}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <TabsList>
                            <TabsTrigger value="onNow">
                                <Radio className="h-4 w-4" />
                                {t('live:tab_on_now')}
                            </TabsTrigger>
                            <TabsTrigger value="guide">
                                <ListTree className="h-4 w-4" />
                                {t('live:tab_guide')}
                            </TabsTrigger>
                            <TabsTrigger value="channels">
                                <LayoutList className="h-4 w-4" />
                                {t('live:tab_channels')}
                            </TabsTrigger>
                            {showRecordings && (
                                <TabsTrigger value="recordings">
                                    <CalendarClock className="h-4 w-4" />
                                    {t('live:tab_recordings')}
                                </TabsTrigger>
                            )}
                        </TabsList>
                        {showChannelControls && (
                            <LiveTvChannelSearchBar
                                searchTerm={searchTerm}
                                onSearchTermChange={setSearchTerm}
                                sortMode={sortMode}
                                onSortModeChange={setSortMode}
                                className="w-full sm:w-auto sm:max-w-sm"
                            />
                        )}
                    </div>

                    {showChannelControls && (
                        <LiveTvFilterChips value={categoryFilter} onChange={setCategoryFilter} />
                    )}

                    <TabsContent value="onNow">
                        <LiveTvOnNow />
                    </TabsContent>
                    <TabsContent value="guide">
                        <LiveTvGuide {...channelList} />
                    </TabsContent>
                    <TabsContent value="channels">
                        <LiveTvChannels {...channelList} />
                    </TabsContent>
                    {showRecordings && (
                        <TabsContent value="recordings">
                            <LiveTvRecordings />
                        </TabsContent>
                    )}
                </Tabs>
            </ProgramDetailsProvider>
        </Page>
    );
};

export default LivetvPage;

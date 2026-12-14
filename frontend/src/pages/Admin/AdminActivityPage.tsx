import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Server, Users } from 'lucide-react';
import { useInfiniteActivityLog, useItemSeries } from '@pelagica/core';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { ActivityRowsSkeleton } from './components/ActivityEntryRow';
import { ActivityChainRow } from './components/ActivityChainRow';
import { groupActivityChains } from './activityChains';
import { UserFilterSelect } from './components/UserFilterSelect';

const ALL = 'all';
const SYSTEM = 'system';

const AdminActivityPage = () => {
    const { t } = useTranslation('admin');
    const [searchParams, setSearchParams] = useSearchParams();
    const filter = searchParams.get('user') ?? ALL;

    const hasUserId = filter === ALL ? undefined : filter !== SYSTEM;
    const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
        useInfiniteActivityLog({ hasUserId });

    const filtered = useMemo(() => {
        const all = data?.pages.flatMap((page) => page.Items ?? []) ?? [];
        return filter === ALL || filter === SYSTEM
            ? all
            : all.filter((entry) => entry.UserId === filter);
    }, [data, filter]);

    const playedItemIds = useMemo(
        () =>
            filtered
                .filter((e) => e.Type === 'VideoPlayback' || e.Type === 'VideoPlaybackStopped')
                .flatMap((e) => (e.ItemId ? [e.ItemId] : [])),
        [filtered]
    );
    const { data: seriesByItem } = useItemSeries(playedItemIds);

    const entries = useMemo(
        () => groupActivityChains(filtered, seriesByItem),
        [filtered, seriesByItem]
    );

    const setFilter = (value: string) =>
        setSearchParams(value === ALL ? {} : { user: value }, { replace: true });

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-2xl font-semibold">{t('activity')}</h1>

                <UserFilterSelect
                    value={filter}
                    onValueChange={setFilter}
                    options={[
                        { value: ALL, label: t('activity_filter_all'), icon: Users },
                        { value: SYSTEM, label: t('activity_filter_system'), icon: Server },
                    ]}
                />
            </div>

            <section className="rounded-2xl border border-border bg-background/60 backdrop-blur shadow-sm p-4 flex flex-col gap-4">
                {isLoading && <ActivityRowsSkeleton rows={12} />}

                {isError && <p className="text-sm text-muted-foreground">{t('activity_error')}</p>}

                {data && entries.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        {hasNextPage ? t('activity_none_loaded') : t('activity_empty')}
                    </p>
                )}

                {entries.length > 0 && (
                    <ul className="flex flex-col gap-3">
                        {entries.map((chain) => (
                            <ActivityChainRow key={chain.head.Id} chain={chain} />
                        ))}
                    </ul>
                )}

                {hasNextPage && (
                    <Button
                        variant="outline"
                        size="sm"
                        className="self-center rounded-full"
                        disabled={isFetchingNextPage}
                        onClick={() => fetchNextPage()}
                    >
                        {isFetchingNextPage && <Spinner />}
                        {t('load_more')}
                    </Button>
                )}
            </section>
        </div>
    );
};

export default AdminActivityPage;

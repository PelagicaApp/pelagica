import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Server, Users } from 'lucide-react';
import {
    getUserProfileImageUrl,
    useInfiniteActivityLog,
    useItemSeries,
    useUsers,
} from '@pelagica/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { ActivityRowsSkeleton } from './components/ActivityEntryRow';
import { ActivityChainRow } from './components/ActivityChainRow';
import { groupActivityChains } from './activityChains';

const ALL = 'all';
const SYSTEM = 'system';

const AdminActivityPage = () => {
    const { t } = useTranslation('admin');
    const [searchParams, setSearchParams] = useSearchParams();
    const filter = searchParams.get('user') ?? ALL;
    const { data: users } = useUsers();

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

                <Select value={filter} onValueChange={setFilter}>
                    <SelectTrigger className="w-56 rounded-full">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL}>
                            <Users className="text-muted-foreground" />
                            {t('activity_filter_all')}
                        </SelectItem>
                        <SelectItem value={SYSTEM}>
                            <Server className="text-muted-foreground" />
                            {t('activity_filter_system')}
                        </SelectItem>
                        {users && users.length > 0 && (
                            <>
                                <SelectSeparator />
                                <SelectGroup>
                                    <SelectLabel>{t('users')}</SelectLabel>
                                    {users.map((user) => (
                                        <SelectItem key={user.Id} value={user.Id!}>
                                            <Avatar className="h-5 w-5">
                                                <AvatarImage
                                                    src={getUserProfileImageUrl(
                                                        user.Id!,
                                                        user.PrimaryImageTag
                                                    )}
                                                />
                                                <AvatarFallback className="text-[10px]">
                                                    {user.Name?.charAt(0).toUpperCase()}
                                                </AvatarFallback>
                                            </Avatar>
                                            {user.Name}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </>
                        )}
                    </SelectContent>
                </Select>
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

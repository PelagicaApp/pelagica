import { useMemo } from 'react';
import { useAllLiveTvChannels, type LiveTvChannelFilterOptions } from '@pelagica/core';
import { compareChannels, getChannelNumber, type ChannelSortMode } from './liveTvUtils';

interface UseLiveTvChannelListOptions {
    filters?: LiveTvChannelFilterOptions;
    searchTerm?: string;
    sortMode?: ChannelSortMode;
    enabled?: boolean;
}

export function useLiveTvChannelList({
    filters,
    searchTerm = '',
    sortMode = 'number',
    enabled = true,
}: UseLiveTvChannelListOptions = {}) {
    const query = useAllLiveTvChannels(filters, { enabled });

    const sorted = useMemo(
        () => [...(query.data?.items ?? [])].sort((a, b) => compareChannels(a, b, sortMode)),
        [query.data, sortMode]
    );

    const channels = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        if (!term) return sorted;
        return sorted.filter(
            (channel) =>
                channel.Name?.toLowerCase().includes(term) ||
                getChannelNumber(channel)?.toLowerCase().startsWith(term)
        );
    }, [sorted, searchTerm]);

    return {
        channels,
        totalChannels: sorted.length,
        isLoading: query.isLoading,
        isError: query.isError,
    };
}

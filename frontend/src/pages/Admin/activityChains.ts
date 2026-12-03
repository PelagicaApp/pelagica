import type { ActivityLogEntry } from '@jellyfin/sdk/lib/generated-client/models';

const SESSION_TYPES = new Set(['SessionStarted', 'SessionEnded']);
const PLAYBACK_TYPES = new Set(['VideoPlayback', 'VideoPlaybackStopped']);

export interface ActivityChain {
    head: ActivityLogEntry;
    collapsed: ActivityLogEntry[];
}

const isSession = (entry: ActivityLogEntry) => SESSION_TYPES.has(entry.Type ?? '');
const isPlayback = (entry: ActivityLogEntry) => PLAYBACK_TYPES.has(entry.Type ?? '');

type ChainState =
    | { kind: 'session'; names: Map<string, string | undefined> }
    | { kind: 'series'; seriesId: string }
    | null;

const startState = (entry: ActivityLogEntry, seriesByItem: Record<string, string>): ChainState => {
    if (isSession(entry)) return { kind: 'session', names: new Map([[entry.Type!, entry.Name]]) };
    const seriesId = entry.ItemId ? seriesByItem[entry.ItemId] : undefined;
    if (isPlayback(entry) && seriesId) return { kind: 'series', seriesId };
    return null;
};

export const groupActivityChains = (
    entries: ActivityLogEntry[],
    seriesByItem: Record<string, string> = {}
): ActivityChain[] => {
    const chains: ActivityChain[] = [];
    let state: ChainState = null;

    for (const entry of entries) {
        const current = chains[chains.length - 1];
        const sameUser = current && entry.UserId === current.head.UserId;

        if (current && sameUser && state?.kind === 'session' && isSession(entry)) {
            const type = entry.Type!;
            if (
                entry.ShortOverview === current.head.ShortOverview &&
                (!state.names.has(type) || state.names.get(type) === entry.Name)
            ) {
                current.collapsed.push(entry);
                state.names.set(type, entry.Name);
                continue;
            }
        }

        if (
            current &&
            sameUser &&
            state?.kind === 'series' &&
            isPlayback(entry) &&
            entry.ItemId &&
            seriesByItem[entry.ItemId] === state.seriesId
        ) {
            current.collapsed.push(entry);
            continue;
        }

        chains.push({ head: entry, collapsed: [] });
        state = startState(entry, seriesByItem);
    }

    return chains;
};

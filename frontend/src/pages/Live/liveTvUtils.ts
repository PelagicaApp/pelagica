import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import type { TFunction } from 'i18next';
import { useEffect, useState } from 'react';
import { getPrimaryImageUrl, getThumbUrl, type ImageSize } from '@pelagica/core';

export type ChannelSortMode = 'number' | 'name';

/** Splits "5.1" / "12-3" / "101" into numeric parts */
function channelNumberParts(number?: string | null): number[] | null {
    if (!number) return null;
    const parts = number.split(/[.\-_ ]/).map((p) => Number.parseInt(p, 10));
    return parts.some((p) => Number.isNaN(p)) ? null : parts;
}

function compareByName(a: BaseItemDto, b: BaseItemDto): number {
    return (a.Name ?? '').localeCompare(b.Name ?? '', undefined, {
        numeric: true,
        sensitivity: 'base',
    });
}

export function compareChannels(a: BaseItemDto, b: BaseItemDto, mode: ChannelSortMode): number {
    if (mode === 'name') return compareByName(a, b);

    const pa = channelNumberParts(a.ChannelNumber ?? a.Number);
    const pb = channelNumberParts(b.ChannelNumber ?? b.Number);
    if (pa && !pb) return -1;
    if (!pa && pb) return 1;
    if (pa && pb) {
        for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
            const diff = (pa[i] ?? -1) - (pb[i] ?? -1);
            if (diff !== 0) return diff;
        }
    }
    return compareByName(a, b);
}

export function getChannelNumber(channel: BaseItemDto): string | undefined {
    return channel.ChannelNumber ?? channel.Number ?? undefined;
}

export function formatTime(date: Date | string): string {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatRange(startDate?: string | null, endDate?: string | null): string {
    if (!startDate || !endDate) return '';
    return `${formatTime(startDate)} - ${formatTime(endDate)}`;
}

export function getProgramProgress(program: BaseItemDto | null | undefined, now: number) {
    if (!program?.StartDate || !program.EndDate) return null;
    const start = new Date(program.StartDate).getTime();
    const end = new Date(program.EndDate).getTime();
    if (now < start || now >= end || end <= start) return null;
    return ((now - start) / (end - start)) * 100;
}

export function isProgramAiring(program: BaseItemDto | null | undefined, now: number) {
    return getProgramProgress(program, now) !== null;
}

export function hasProgramEnded(program: BaseItemDto, now: number) {
    return Boolean(program.EndDate && new Date(program.EndDate).getTime() <= now);
}

export function getMinutesLeft(program: BaseItemDto, now: number): number | null {
    if (!program.EndDate) return null;
    return Math.max(0, Math.round((new Date(program.EndDate).getTime() - now) / 60000));
}

export type ProgramCategory = 'movie' | 'sports' | 'news' | 'kids' | 'series';

export function getProgramCategory(program: BaseItemDto): ProgramCategory | null {
    if (program.IsMovie) return 'movie';
    if (program.IsSports) return 'sports';
    if (program.IsNews) return 'news';
    if (program.IsKids) return 'kids';
    if (program.IsSeries) return 'series';
    return null;
}

export const CATEGORY_STYLES: Record<ProgramCategory, { bar: string; tag: string }> = {
    movie: { bar: 'bg-violet-500', tag: 'bg-violet-500/15 text-violet-600 dark:text-violet-300' },
    sports: {
        bar: 'bg-emerald-500',
        tag: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    news: { bar: 'bg-sky-500', tag: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
    kids: { bar: 'bg-amber-500', tag: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
    series: { bar: 'bg-rose-500', tag: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
};

export function formatEpisodeInfo(program: BaseItemDto, t: TFunction): string | undefined {
    const season = program.ParentIndexNumber;
    const episode = program.IndexNumber;
    const title = program.EpisodeTitle;
    if (season == null && episode == null && !title) return undefined;
    return [
        season != null ? t('live:guide_season', { number: season }) : undefined,
        episode != null ? t('live:guide_episode', { number: episode }) : undefined,
        title || undefined,
    ]
        .filter(Boolean)
        .join(' · ');
}

export function getProgramImage(
    program: BaseItemDto,
    size: ImageSize
): { url: string; isChannelLogo: boolean } | null {
    if (program.Id && program.ImageTags?.Primary) {
        return {
            url: getPrimaryImageUrl(program.Id, size, program.ImageTags.Primary),
            isChannelLogo: false,
        };
    }
    if (program.Id && program.ImageTags?.Thumb) {
        return {
            url: getThumbUrl(program.Id, size, program.ImageTags.Thumb),
            isChannelLogo: false,
        };
    }
    if (program.ChannelId && program.ChannelPrimaryImageTag) {
        return {
            url: getPrimaryImageUrl(program.ChannelId, size, program.ChannelPrimaryImageTag),
            isChannelLogo: true,
        };
    }
    return null;
}

/** Re-renders every `intervalMs` so progress bars and "now" markers stay current. */
export function useNow(intervalMs = 30000): number {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), intervalMs);
        return () => clearInterval(interval);
    }, [intervalMs]);
    return now;
}

const RECENT_CHANNELS_KEY = 'liveTvRecentChannels';
const RECENT_CHANNELS_MAX = 12;

export function getRecentChannelIds(): string[] {
    try {
        const parsed = JSON.parse(localStorage.getItem(RECENT_CHANNELS_KEY) ?? '[]');
        return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
        return [];
    }
}

export function addRecentChannel(channelId: string) {
    const ids = [channelId, ...getRecentChannelIds().filter((id) => id !== channelId)];
    localStorage.setItem(RECENT_CHANNELS_KEY, JSON.stringify(ids.slice(0, RECENT_CHANNELS_MAX)));
}

export const PROGRAM_WINDOW_MS = 4 * 60 * 60 * 1000;

export function getWindowStart(ms: number): number {
    return Math.floor(ms / PROGRAM_WINDOW_MS) * PROGRAM_WINDOW_MS;
}

export function groupProgramsByChannel(programs: BaseItemDto[]): Map<string, BaseItemDto[]> {
    const map = new Map<string, BaseItemDto[]>();
    for (const program of programs) {
        if (!program.ChannelId || !program.StartDate || !program.EndDate) continue;
        const list = map.get(program.ChannelId) ?? [];
        list.push(program);
        map.set(program.ChannelId, list);
    }
    for (const list of map.values()) {
        list.sort((a, b) => new Date(a.StartDate!).getTime() - new Date(b.StartDate!).getTime());
    }
    return map;
}
